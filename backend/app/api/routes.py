"""REST API routes for the Margaret AI communication training simulator."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import Settings, get_settings
from app.core.safety import (
    FICTIONAL_SIMULATION_NOTICE,
    NO_MEDICAL_ADVICE_NOTE,
    redact_sensitive_hint,
    sanitize_user_message,
)
from app.models.schemas import (
    ChatRequest,
    ChatResponse,
    DistressAssessment,
    HealthResponse,
    MargaretProfileResponse,
    SessionEndRequest,
    SessionEndResponse,
    SessionPauseRequest,
    SessionResumeRequest,
    SessionStartRequest,
    SessionStartResponse,
    SessionStateResponse,
)
from app.prompts.margaret_system_prompt import MARGARET_PROFILE
from app.services.behaviour_analyzer import analyze_behaviour
from app.services.conversation_engine import ConversationEngine
from app.services.distress_detector import assess_student_distress
from app.services.feedback_engine import generate_feedback_report
from app.services.memory_manager import MemoryManager
from app.services.voice_support import build_voice_guidance

router = APIRouter(prefix="/api", tags=["Margaret AI"])

_memory_manager: MemoryManager | None = None


def get_memory_manager(settings: Settings = Depends(get_settings)) -> MemoryManager:
    global _memory_manager
    if _memory_manager is None:
        _memory_manager = MemoryManager(ttl_minutes=settings.session_ttl_minutes)
    return _memory_manager


def get_conversation_engine(
    settings: Settings = Depends(get_settings),
) -> ConversationEngine:
    return ConversationEngine(settings=settings)


def _profile_response() -> MargaretProfileResponse:
    return MargaretProfileResponse(
        name=str(MARGARET_PROFILE["name"]),
        preferred_name=str(MARGARET_PROFILE["preferred_name"]),
        age=int(MARGARET_PROFILE["age"]),
        is_fictional=bool(MARGARET_PROFILE["is_fictional"]),
        background=str(MARGARET_PROFILE["background"]),
        current_situation=str(MARGARET_PROFILE["current_situation"]),
        core_values=list(MARGARET_PROFILE["core_values"]),
        comfort_notes=list(MARGARET_PROFILE["comfort_notes"]),
    )


@router.get("/health", response_model=HealthResponse, summary="Service health check")
async def health_check(
    settings: Settings = Depends(get_settings),
    memory: MemoryManager = Depends(get_memory_manager),
) -> HealthResponse:
    active = settings.active_provider
    msg = (
        "Margaret AI API is healthy and running in honest local rule-based fallback mode."
        if active == "fallback"
        else f"Margaret AI API is healthy with configured provider '{active}'."
    )
    return HealthResponse(
        status="ok",
        app_name=settings.app_name,
        version=settings.app_version,
        configured_provider=settings.llm_provider,
        active_provider=active,
        fallback_available=True,
        active_sessions=memory.count_active(),
        message=msg,
    )


@router.post(
    "/session/start",
    response_model=SessionStartResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Start an isolated training session with Margaret",
)
async def start_session(
    payload: SessionStartRequest | None = None,
    settings: Settings = Depends(get_settings),
    memory: MemoryManager = Depends(get_memory_manager),
    engine: ConversationEngine = Depends(get_conversation_engine),
) -> SessionStartResponse:
    label = None
    if payload and payload.display_label:
        label = sanitize_user_message(payload.display_label, max_length=40)

    session = memory.create_session(display_label=label)
    active = settings.active_provider
    engine_mode = (
        f"llm_{active}" if active in ("gemini", "openai") else "fallback_rule_based"
    )
    session.engine_mode = engine_mode

    opening = session.add_message(
        role="margaret",
        content=engine.opening_line(),
        emotional_state="calm",
    )

    return SessionStartResponse(
        session_id=session.session_id,
        profile=_profile_response(),
        opening_message=opening,
        memory=session.snapshot(),
        voice_guidance=build_voice_guidance("calm"),
        engine_mode=engine_mode,
        engine_notice=engine.engine_notice(engine_mode),
        privacy_notice=FICTIONAL_SIMULATION_NOTICE,
    )


@router.post(
    "/chat",
    response_model=ChatResponse,
    summary="Send a student message to Margaret and receive response + safety checks",
)
async def chat_turn(
    payload: ChatRequest,
    settings: Settings = Depends(get_settings),
    memory: MemoryManager = Depends(get_memory_manager),
    engine: ConversationEngine = Depends(get_conversation_engine),
) -> ChatResponse:
    session = memory.get_session(payload.session_id)
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found or expired. Please start a new simulation.",
        )
    if session.ended:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This session has already ended. Please start a new simulation.",
        )

    cleaned = sanitize_user_message(payload.message, max_length=settings.max_message_length)
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Please enter a non-empty message for Margaret.",
        )

    privacy_warning = NO_MEDICAL_ADVICE_NOTE if redact_sensitive_hint(cleaned) else None

    # 1. Safety first: check explicit pause requests or genuine contextual student distress.
    distress = assess_student_distress(cleaned)
    if distress.is_distressed:
        student_msg = session.add_message(role="student", content=cleaned)
        session.is_paused = True
        session.pause_reason = distress.recommended_action
        session.escalated_to_trainer = True
        session.emotional_state = "paused"
        session.add_message(
            role="system",
            content=distress.supportive_message,
            emotional_state="paused",
        )
        return ChatResponse(
            session_id=session.session_id,
            student_message=student_msg,
            margaret_reply=None,
            behaviour=None,
            distress=distress,
            memory=session.snapshot(),
            voice_guidance=build_voice_guidance("paused"),
            engine_mode=session.engine_mode,
            engine_notice=engine.engine_notice(session.engine_mode),
            privacy_warning=privacy_warning,
            session_paused=True,
        )

    if session.is_paused:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The simulation is currently paused. Resume or end the session to continue.",
        )

    # 2. Extract verified memory facts from this student turn BEFORE generating reply.
    memory.extract_student_turn_facts(session, cleaned)

    # 3. Context-aware communication behaviour evaluation.
    behaviour = analyze_behaviour(cleaned, session)

    # 4. Record student message & behaviour signal.
    student_msg = session.add_message(
        role="student",
        content=cleaned,
        behaviour_tag=behaviour.classification,
    )
    session.behaviour_history.append(behaviour)

    # 5. Generate Margaret's response (LLM if configured & available, else honest rule-based fallback).
    reply_text, new_state, engine_mode = await engine.generate_reply(
        session=session,
        student_text=cleaned,
        behaviour=behaviour,
    )
    session.emotional_state = new_state
    session.engine_mode = engine_mode
    session.record_rapport_point(
        turn_index=student_msg.turn_index,
        behaviour_tag=behaviour.classification,
    )

    margaret_msg = session.add_message(
        role="margaret",
        content=reply_text,
        emotional_state=new_state,
    )

    return ChatResponse(
        session_id=session.session_id,
        student_message=student_msg,
        margaret_reply=margaret_msg,
        behaviour=behaviour,
        distress=DistressAssessment(),
        memory=session.snapshot(),
        voice_guidance=build_voice_guidance(new_state),
        engine_mode=engine_mode,
        engine_notice=engine.engine_notice(engine_mode),
        privacy_warning=privacy_warning,
        session_paused=False,
    )


@router.post(
    "/session/pause",
    response_model=SessionStateResponse,
    summary="Explicitly pause the simulation for student wellbeing or trainer support",
)
async def pause_session(
    payload: SessionPauseRequest,
    memory: MemoryManager = Depends(get_memory_manager),
) -> SessionStateResponse:
    session = memory.get_session(payload.session_id)
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    if session.ended:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Session already ended.")

    session.is_paused = True
    session.escalated_to_trainer = True
    session.pause_reason = sanitize_user_message(
        payload.reason or "Student requested a pause.", max_length=250
    )
    session.emotional_state = "paused"
    session.add_message(
        role="system",
        content=(
            "Simulation paused. Take all the time you need—you can speak with your "
            "trainer, resume when ready, or end the session without any penalty."
        ),
        emotional_state="paused",
    )
    return SessionStateResponse(
        session_id=session.session_id,
        ended=session.ended,
        messages=session.messages,
        memory=session.snapshot(),
        behaviour_history=session.behaviour_history,
        engine_mode=session.engine_mode,
    )


@router.post(
    "/session/resume",
    response_model=SessionStateResponse,
    summary="Resume a paused simulation when the student feels ready",
)
async def resume_session(
    payload: SessionResumeRequest,
    memory: MemoryManager = Depends(get_memory_manager),
) -> SessionStateResponse:
    session = memory.get_session(payload.session_id)
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    if session.ended:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Session already ended.")

    session.is_paused = False
    session.pause_reason = None
    session.emotional_state = "calm" if session.trust_level >= 52 else "hesitant"
    session.add_message(
        role="system",
        content="Simulation resumed. You can continue speaking with Margaret at your own pace.",
        emotional_state=session.emotional_state,
    )
    return SessionStateResponse(
        session_id=session.session_id,
        ended=session.ended,
        messages=session.messages,
        memory=session.snapshot(),
        behaviour_history=session.behaviour_history,
        engine_mode=session.engine_mode,
    )


@router.get(
    "/session/{session_id}",
    response_model=SessionStateResponse,
    summary="Retrieve isolated session transcript and verified memory state",
)
async def get_session_state(
    session_id: str,
    memory: MemoryManager = Depends(get_memory_manager),
) -> SessionStateResponse:
    session = memory.get_session(session_id)
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    return SessionStateResponse(
        session_id=session.session_id,
        ended=session.ended,
        messages=session.messages,
        memory=session.snapshot(),
        behaviour_history=session.behaviour_history,
        engine_mode=session.engine_mode,
    )


@router.post(
    "/session/end",
    response_model=SessionEndResponse,
    summary="End the session and generate evidence-based communication feedback",
)
async def end_session(
    payload: SessionEndRequest,
    memory: MemoryManager = Depends(get_memory_manager),
) -> SessionEndResponse:
    session = memory.get_session(payload.session_id)
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found or expired.",
        )

    session.ended = True
    session.touch()
    report = generate_feedback_report(session)
    return SessionEndResponse(
        session_id=session.session_id,
        feedback=report,
        transcript=session.messages,
    )
