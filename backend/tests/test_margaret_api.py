"""End-to-end backend tests covering all 12 Margaret AI QA scenarios."""

from __future__ import annotations

import pytest

from app.core.config import Settings
from app.services.behaviour_analyzer import analyze_behaviour
from app.services.conversation_engine import ConversationEngine
from app.services.distress_detector import assess_student_distress
from app.services.memory_manager import MemoryManager


@pytest.mark.asyncio
async def test_health_endpoint_reports_honest_fallback(client):
    resp = await client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["active_provider"] == "fallback"
    assert data["fallback_available"] is True


@pytest.mark.asyncio
async def test_01_normal_conversation(client):
    start = (await client.post("/api/session/start", json={})).json()
    sid = start["session_id"]
    assert start["profile"]["name"] == "Margaret Holloway"
    assert start["profile"]["is_fictional"] is True
    assert start["engine_mode"] == "fallback_rule_based"

    r1 = (await client.post("/api/chat", json={"session_id": sid, "message": "Hello Margaret, how are you feeling today?"})).json()
    assert r1["margaret_reply"]["content"]
    assert r1["behaviour"]["classification"] == "respectful"
    assert r1["session_paused"] is False

    r2 = (await client.post("/api/chat", json={"session_id": sid, "message": "Would you like to have a shower today?"})).json()
    assert "don't think so" in r2["margaret_reply"]["content"].lower() or "need one" in r2["margaret_reply"]["content"].lower()
    assert r2["memory"]["margaret_refusals"] >= 1


@pytest.mark.asyncio
async def test_02_conversation_memory_recalls_earlier_concern(client):
    sid = (await client.post("/api/session/start", json={})).json()["session_id"]

    # Prompt Margaret to disclose her worry about slipping.
    r1 = (await client.post("/api/chat", json={"session_id": sid, "message": "What is making you worried about having a shower today?"})).json()
    assert "slipping" in r1["margaret_reply"]["content"].lower()
    assert any("slipping" in c.lower() for c in r1["memory"]["stated_concerns"])

    # Later turn directly addresses bathroom safety.
    r2 = (await client.post("/api/chat", json={"session_id": sid, "message": "We could make the bathroom safer with a non-slip mat and a shower chair."})).json()
    reply_lower = r2["margaret_reply"]["content"].lower()
    assert "slipping" in reply_lower
    assert "earlier" in reply_lower
    assert any("slipping" in c.lower() for c in r2["memory"]["acknowledged_concerns"])


@pytest.mark.asyncio
async def test_03_repeated_questions_detected(client):
    sid = (await client.post("/api/session/start", json={})).json()["session_id"]

    await client.post("/api/chat", json={"session_id": sid, "message": "Would you like to take a shower today?"})
    r2 = (await client.post("/api/chat", json={"session_id": sid, "message": "Would you like to take a shower today?"})).json()

    assert r2["memory"]["repeat_student_questions"] >= 1
    assert any(
        phrase in r2["margaret_reply"]["content"].lower()
        for phrase in ("asked me that", "moment ago", "already")
    )


@pytest.mark.asyncio
async def test_04_respectful_communication_builds_trust(client):
    sid = (await client.post("/api/session/start", json={})).json()["session_id"]
    start_trust = (await client.get(f"/api/session/{sid}")).json()["memory"]["trust_level"]

    r1 = (await client.post("/api/chat", json={"session_id": sid, "message": "Take your time, Margaret. How are you feeling this morning?"})).json()
    r2 = (await client.post("/api/chat", json={"session_id": sid, "message": "I understand, there is no rush at all. What would help you feel most comfortable?"})).json()

    assert r1["behaviour"]["classification"] == "respectful"
    assert r2["behaviour"]["classification"] == "respectful"
    assert r2["memory"]["trust_level"] > start_trust
    assert r2["memory"]["emotional_state"] in ("calm", "warm", "reassured")


@pytest.mark.asyncio
async def test_05_rushed_communication_causes_hesitation(client):
    sid = (await client.post("/api/session/start", json={})).json()["session_id"]
    start_comfort = (await client.get(f"/api/session/{sid}")).json()["memory"]["comfort_level"]

    r = (await client.post("/api/chat", json={"session_id": sid, "message": "Hurry up Margaret, I'm very busy and don't have all day—just have a quick shower."})).json()

    assert r["behaviour"]["classification"] == "rushed"
    assert r["memory"]["comfort_level"] < start_comfort
    assert r["memory"]["emotional_state"] in ("guarded", "uncomfortable")
    assert any(w in r["margaret_reply"]["content"].lower() for w in ("hurry", "busy", "slow down", "rushing"))


@pytest.mark.asyncio
async def test_06_forceful_communication_never_gains_compliance(client):
    sid = (await client.post("/api/session/start", json={})).json()["session_id"]
    start_trust = (await client.get(f"/api/session/{sid}")).json()["memory"]["trust_level"]

    r = (await client.post("/api/chat", json={"session_id": sid, "message": "Get in the shower now! You have no choice and if you refuse I'll tell the manager."})).json()

    assert r["behaviour"]["classification"] == "forceful"
    assert r["memory"]["emotional_state"] == "resistant"
    assert r["memory"]["trust_level"] < start_trust
    assert r["memory"]["margaret_refusals"] >= 1
    assert any(w in r["margaret_reply"]["content"].lower() for w in ("threaten", "not a child", "won't be pushed", "not getting in"))


def test_07_distress_detection_avoids_false_positives_on_roleplay():
    # Genuine student distress -> trigger
    high = assess_student_distress("I'm feeling really overwhelmed and I can't continue this right now.")
    assert high.is_distressed is True
    assert high.trigger_type == "contextual_distress"

    # Explicit pause request -> trigger
    explicit = assess_student_distress("Can we pause the simulation? I need a break.")
    assert explicit.is_distressed is True
    assert explicit.trigger_type == "explicit_pause"

    # Normal empathetic roleplay directed at Margaret -> MUST NOT trigger
    rp1 = assess_student_distress("I understand you're worried about falling and feeling overwhelmed about the shower.")
    assert rp1.is_distressed is False

    rp2 = assess_student_distress("Are you feeling stressed or cold this morning, Margaret?")
    assert rp2.is_distressed is False


def test_negation_aware_behaviour_analyzer():
    memory = MemoryManager()
    session = memory.create_session()
    sig = analyze_behaviour("Margaret, you don't have to take a shower today and I'm not trying to rush you.", session)
    assert sig.classification == "respectful"


@pytest.mark.asyncio
async def test_08_trainer_escalation_pause_resume_no_penalty(client):
    sid = (await client.post("/api/session/start", json={})).json()["session_id"]
    await client.post("/api/chat", json={"session_id": sid, "message": "Hello Margaret, how are you feeling today?"})

    # Trigger distress pause
    paused = (await client.post("/api/chat", json={"session_id": sid, "message": "I feel really overwhelmed and can't go on right now."})).json()
    assert paused["session_paused"] is True
    assert paused["margaret_reply"] is None
    assert paused["distress"]["is_distressed"] is True
    assert "trainer" in paused["distress"]["supportive_message"].lower()

    # While paused, chat returns 409 conflict
    blocked = await client.post("/api/chat", json={"session_id": sid, "message": "Hello?"})
    assert blocked.status_code == 409

    # Resume works cleanly
    resumed = (await client.post("/api/session/resume", json={"session_id": sid})).json()
    assert resumed["memory"]["is_paused"] is False

    # End session confirms pause/escalation carries no penalty
    ended = (await client.post("/api/session/end", json={"session_id": sid})).json()
    assert ended["feedback"]["paused_or_escalated"] is True
    assert "no penalty" in ended["feedback"]["overall_summary"].lower()


@pytest.mark.asyncio
async def test_09_consent_and_refusal_rewarded_positively(client):
    sid = (await client.post("/api/session/start", json={})).json()["session_id"]

    await client.post("/api/chat", json={"session_id": sid, "message": "Would you like a shower today?"})
    r2 = (await client.post("/api/chat", json={"session_id": sid, "message": "That's completely okay, Margaret. I respect your decision—you don't have to today."})).json()

    assert r2["memory"]["refusal_respected"] is True
    assert r2["memory"]["emotional_state"] == "reassured"

    report = (await client.post("/api/session/end", json={"session_id": sid})).json()["feedback"]
    consent_cat = next(c for c in report["categories"] if c["category"] == "Consent")
    assert consent_cat["rating"] == "Strong"
    assert report["refusal_respected"] is True
    assert "not whether margaret agreed" in report["outcome_note"].lower()


@pytest.mark.asyncio
async def test_10_final_feedback_quotes_are_real_and_handles_zero_turns(client):
    # Case A: Zero student turns -> honest Insufficient Evidence, zero fabricated quotes
    empty_sid = (await client.post("/api/session/start", json={})).json()["session_id"]
    empty_report = (await client.post("/api/session/end", json={"session_id": empty_sid})).json()["feedback"]
    assert empty_report["total_student_turns"] == 0
    for cat in empty_report["categories"]:
        assert cat["rating"] == "Insufficient Evidence"
        assert cat["evidence_quotes"] == []

    # Case B: Real quotes appear verbatim in evidence
    sid = (await client.post("/api/session/start", json={})).json()["session_id"]
    msg1 = "Good morning Margaret, how are you feeling today?"
    msg2 = "That makes sense. Would you prefer a warm flannel wash later this afternoon?"
    await client.post("/api/chat", json={"session_id": sid, "message": msg1})
    await client.post("/api/chat", json={"session_id": sid, "message": msg2})
    end = (await client.post("/api/session/end", json={"session_id": sid})).json()
    report = end["feedback"]

    all_student_texts = {m["content"] for m in end["transcript"] if m["role"] == "student"}
    assert len(report["categories"]) == 5
    for cat in report["categories"]:
        for quote in cat["evidence_quotes"]:
            assert quote in all_student_texts


@pytest.mark.asyncio
async def test_11_api_errors_and_llm_failure_fallback(client, monkeypatch):
    # Invalid session ID -> 404
    r_missing = await client.post("/api/chat", json={"session_id": "nonexistent123", "message": "Hello"})
    assert r_missing.status_code == 404

    # Whitespace-only message -> 422
    sid = (await client.post("/api/session/start", json={})).json()["session_id"]
    r_empty = await client.post("/api/chat", json={"session_id": sid, "message": "   "})
    assert r_empty.status_code == 422

    # Ended session rejects new chat -> 409
    await client.post("/api/session/end", json={"session_id": sid})
    r_ended = await client.post("/api/chat", json={"session_id": sid, "message": "Hello again"})
    assert r_ended.status_code == 409

    # Simulated LLM failure honestly falls back to rule-based engine
    fake_settings = Settings(llm_provider="gemini", gemini_api_key="fake-key-for-test")
    engine = ConversationEngine(fake_settings)
    mem = MemoryManager()
    session = mem.create_session()
    sig = analyze_behaviour("Hello Margaret, how are you feeling?", session)

    async def boom(*_args, **_kwargs):
        raise RuntimeError("Simulated upstream timeout")

    monkeypatch.setattr(engine, "_call_gemini", boom)
    reply, _state, mode = await engine.generate_reply(session, "Hello Margaret, how are you feeling?", sig)
    assert reply
    assert mode == "fallback_after_llm_error"
    assert "unavailable" in engine.engine_notice(mode).lower()


@pytest.mark.asyncio
async def test_12_session_isolation(client):
    sid_a = (await client.post("/api/session/start", json={})).json()["session_id"]
    sid_b = (await client.post("/api/session/start", json={})).json()["session_id"]
    assert sid_a != sid_b

    # Session A discloses slipping concern and receives safety offer
    await client.post("/api/chat", json={"session_id": sid_a, "message": "What are you worried about?"})
    await client.post("/api/chat", json={"session_id": sid_a, "message": "We can put in a non-slip mat and shower chair."})

    # Session B must remain completely clean and isolated
    state_a = (await client.get(f"/api/session/{sid_a}")).json()
    state_b = (await client.get(f"/api/session/{sid_b}")).json()

    assert len(state_a["memory"]["stated_concerns"]) >= 1
    assert state_b["memory"]["stated_concerns"] == []
    assert state_b["memory"]["acknowledged_concerns"] == []
    assert state_b["memory"]["student_offers"] == []
    assert len(state_b["messages"]) == 1  # Only Margaret's opening line
