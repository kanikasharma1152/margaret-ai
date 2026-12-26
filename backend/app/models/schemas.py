"""Pydantic models for API requests, responses, memory, and feedback."""

from datetime import datetime, timezone
from typing import Literal, Optional

from pydantic import BaseModel, Field

BehaviourType = Literal["respectful", "neutral", "rushed", "forceful"]
EmotionalState = Literal[
    "calm",
    "hesitant",
    "anxious",
    "warm",
    "guarded",
    "uncomfortable",
    "resistant",
    "reassured",
    "paused",
]
RoleType = Literal["student", "margaret", "system"]
DistressTriggerType = Literal["none", "explicit_pause", "contextual_distress"]


class ChatMessage(BaseModel):
    id: str
    role: RoleType
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    turn_index: int
    behaviour_tag: Optional[BehaviourType] = None
    emotional_state: Optional[EmotionalState] = None


class MargaretProfileResponse(BaseModel):
    name: str
    preferred_name: str
    age: int
    is_fictional: bool
    background: str
    current_situation: str
    core_values: list[str]
    comfort_notes: list[str]


class RapportPoint(BaseModel):
    turn_index: int
    comfort_level: int = Field(ge=0, le=100)
    trust_level: int = Field(ge=0, le=100)
    behaviour_tag: Optional[BehaviourType] = None
    emotional_state: EmotionalState


class SessionMemorySnapshot(BaseModel):
    emotional_state: EmotionalState = "calm"
    comfort_level: int = Field(default=58, ge=0, le=100)
    trust_level: int = Field(default=55, ge=0, le=100)
    stated_concerns: list[str] = Field(default_factory=list)
    acknowledged_concerns: list[str] = Field(default_factory=list)
    student_offers: list[str] = Field(default_factory=list)
    preferences_shared: list[str] = Field(default_factory=list)
    discussed_topics: list[str] = Field(default_factory=list)
    repeat_student_questions: int = 0
    margaret_refusals: int = 0
    refusal_respected: bool = False
    is_paused: bool = False
    pause_reason: Optional[str] = None
    escalated_to_trainer: bool = False
    rapport_history: list[RapportPoint] = Field(default_factory=list)


class BehaviourSignal(BaseModel):
    classification: BehaviourType
    confidence: Literal["low", "medium", "high"]
    indicators: list[str] = Field(default_factory=list)
    context_note: str
    coach_tip: str = ""
    turn_index: int


class DistressAssessment(BaseModel):
    is_distressed: bool = False
    trigger_type: DistressTriggerType = "none"
    severity: Literal["none", "moderate", "high"] = "none"
    supportive_message: str = ""
    recommended_action: str = ""
    can_resume: bool = True
    evidence: list[str] = Field(default_factory=list)


class VoiceGuidance(BaseModel):
    suggested_rate: float = Field(default=0.92, ge=0.7, le=1.2)
    suggested_pitch: float = Field(default=0.95, ge=0.7, le=1.2)
    tone_hint: str = "warm and unhurried"
    preferred_lang: str = "en-GB"
    browser_speech_note: str = (
        "Uses browser SpeechSynthesis when available; text mode works without audio."
    )


class SessionStartRequest(BaseModel):
    display_label: Optional[str] = Field(
        default=None,
        max_length=40,
        description="Optional non-identifying session label (do not use real personal names).",
    )


class SessionStartResponse(BaseModel):
    session_id: str
    profile: MargaretProfileResponse
    opening_message: ChatMessage
    memory: SessionMemorySnapshot
    voice_guidance: VoiceGuidance
    engine_mode: str
    engine_notice: str
    privacy_notice: str


class ChatRequest(BaseModel):
    session_id: str = Field(..., min_length=8, max_length=128)
    message: str = Field(..., min_length=1, max_length=1200)
    input_mode: Literal["text", "voice"] = "text"


class ChatResponse(BaseModel):
    session_id: str
    student_message: ChatMessage
    margaret_reply: Optional[ChatMessage] = None
    behaviour: Optional[BehaviourSignal] = None
    distress: DistressAssessment
    memory: SessionMemorySnapshot
    voice_guidance: VoiceGuidance
    engine_mode: str
    engine_notice: str
    privacy_warning: Optional[str] = None
    session_paused: bool = False


class SessionPauseRequest(BaseModel):
    session_id: str = Field(..., min_length=8, max_length=128)
    reason: Optional[str] = Field(default="Student requested a pause.", max_length=300)


class SessionResumeRequest(BaseModel):
    session_id: str = Field(..., min_length=8, max_length=128)


class SessionStateResponse(BaseModel):
    session_id: str
    ended: bool
    messages: list[ChatMessage]
    memory: SessionMemorySnapshot
    behaviour_history: list[BehaviourSignal]
    engine_mode: str


class SessionEndRequest(BaseModel):
    session_id: str = Field(..., min_length=8, max_length=128)


class CategoryAssessment(BaseModel):
    category: str
    rating: Literal[
        "Strong",
        "Developing",
        "Needs Attention",
        "Insufficient Evidence",
    ]
    summary: str
    evidence_quotes: list[str] = Field(default_factory=list)
    strengths: list[str] = Field(default_factory=list)
    improvements: list[str] = Field(default_factory=list)
    uncertainty_note: Optional[str] = None


class FeedbackReport(BaseModel):
    session_id: str
    overall_summary: str
    engine_mode: str
    total_student_turns: int
    respectful_turns: int
    neutral_turns: int
    rushed_turns: int
    forceful_turns: int
    paused_or_escalated: bool
    refusal_respected: bool
    stated_concerns_count: int
    acknowledged_concerns_count: int
    outcome_note: str
    categories: list[CategoryAssessment]
    rapport_history: list[RapportPoint] = Field(default_factory=list)
    key_takeaways: list[str]
    disclaimer: str
    generated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class SessionEndResponse(BaseModel):
    session_id: str
    feedback: FeedbackReport
    transcript: list[ChatMessage]


class HealthResponse(BaseModel):
    status: Literal["ok"]
    app_name: str
    version: str
    configured_provider: str
    active_provider: str
    fallback_available: bool
    active_sessions: int
    message: str
