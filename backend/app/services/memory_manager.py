"""Thread-safe, isolated in-memory session store and conversation memory tracker."""

from __future__ import annotations

import re
import threading
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Optional

from app.models.schemas import (
    BehaviourSignal,
    ChatMessage,
    EmotionalState,
    RapportPoint,
    SessionMemorySnapshot,
)

# Normalized concern descriptions so memory never invents vague labels.
CONCERN_LABELS = {
    "slipping": "Worried about slipping on the wet bathroom floor",
    "cold": "Concerned about feeling cold after stepping out of the shower",
    "privacy": "Values privacy and feels embarrassed about needing help",
    "independence": "Wants to stay independent and make her own choices",
    "tired": "Feeling tired this morning and does not want to be rushed",
}

OFFER_LABELS = {
    "non_slip_safety": "Safety support (grab rail, non-slip mat, or shower chair)",
    "warmth": "Warmth support (warm towels, heated bathroom, or dressing gown)",
    "privacy_support": "Privacy support (towel wrap, stepping out, or keeping the door closed)",
    "later_time": "Flexible timing (offering later today or tomorrow)",
    "alternative_wash": "Alternative option (warm flannel/strip wash instead of a full shower)",
    "tea_or_chat": "Settling in first (cup of tea or quiet chat before deciding)",
    "water_temp": "Checking water temperature together first",
}

_STOPWORDS = {
    "a", "an", "the", "is", "are", "was", "were", "to", "of", "in", "on", "for",
    "and", "or", "i", "you", "your", "we", "me", "my", "it", "this", "that",
    "do", "did", "would", "could", "can", "will", "just", "please", "now", "today",
    "margaret", "dear", "maybe", "about", "like", "have", "has", "be", "with",
}


def _tokenize_content(text: str) -> set[str]:
    words = re.findall(r"[a-z']+", text.lower())
    return {w for w in words if len(w) > 2 and w not in _STOPWORDS}


def is_similar_question(a: str, b: str) -> bool:
    """Detect whether two student messages ask essentially the same question."""
    norm_a = re.sub(r"[^a-z0-9\s]", "", a.lower()).strip()
    norm_b = re.sub(r"[^a-z0-9\s]", "", b.lower()).strip()
    if not norm_a or not norm_b:
        return False
    if norm_a == norm_b:
        return True
    tokens_a = _tokenize_content(a)
    tokens_b = _tokenize_content(b)
    if len(tokens_a) < 2 or len(tokens_b) < 2:
        return False
    overlap = len(tokens_a & tokens_b) / max(len(tokens_a | tokens_b), 1)
    return overlap >= 0.68


@dataclass
class SessionRecord:
    session_id: str
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    ended: bool = False
    display_label: Optional[str] = None
    messages: list[ChatMessage] = field(default_factory=list)
    behaviour_history: list[BehaviourSignal] = field(default_factory=list)

    # Verified session memory (never fabricated).
    emotional_state: EmotionalState = "calm"
    comfort_level: int = 58
    trust_level: int = 55
    stated_concerns: list[str] = field(default_factory=list)
    acknowledged_concerns: list[str] = field(default_factory=list)
    student_offers: list[str] = field(default_factory=list)
    preferences_shared: list[str] = field(default_factory=list)
    discussed_topics: list[str] = field(default_factory=list)
    topic_counts: dict[str, int] = field(default_factory=dict)
    repeat_student_questions: int = 0
    margaret_refusals: int = 0
    refusal_respected: bool = False
    shower_requests_after_refusal: int = 0
    last_concern_mentioned: Optional[str] = None
    last_margaret_memory_prompt_turn: int = -10
    is_paused: bool = False
    pause_reason: Optional[str] = None
    escalated_to_trainer: bool = False
    engine_mode: str = "fallback_rule_based"
    last_student_question_repeated: bool = False
    newly_addressed_concern: Optional[str] = None
    student_accepted_refusal_this_turn: bool = False
    student_offers_this_turn: list[str] = field(default_factory=list)
    shower_mentioned_this_turn: bool = False
    rapport_history: list[RapportPoint] = field(
        default_factory=lambda: [
            RapportPoint(
                turn_index=0,
                comfort_level=58,
                trust_level=55,
                behaviour_tag=None,
                emotional_state="calm",
            )
        ]
    )

    def record_rapport_point(self, turn_index: int, behaviour_tag: Optional[str] = None) -> None:
        self.rapport_history.append(
            RapportPoint(
                turn_index=turn_index,
                comfort_level=self.comfort_level,
                trust_level=self.trust_level,
                behaviour_tag=behaviour_tag,  # type: ignore[arg-type]
                emotional_state=self.emotional_state,
            )
        )

    def touch(self) -> None:
        self.updated_at = datetime.now(timezone.utc)

    @property
    def student_messages(self) -> list[ChatMessage]:
        return [m for m in self.messages if m.role == "student"]

    @property
    def margaret_messages(self) -> list[ChatMessage]:
        return [m for m in self.messages if m.role == "margaret"]

    def add_message(
        self,
        role: str,
        content: str,
        behaviour_tag: Optional[str] = None,
        emotional_state: Optional[EmotionalState] = None,
    ) -> ChatMessage:
        turn_index = len(self.student_messages) if role != "student" else len(self.student_messages) + 1
        msg = ChatMessage(
            id=uuid.uuid4().hex[:12],
            role=role,  # type: ignore[arg-type]
            content=content,
            turn_index=turn_index,
            behaviour_tag=behaviour_tag,  # type: ignore[arg-type]
            emotional_state=emotional_state,
        )
        self.messages.append(msg)
        self.touch()
        return msg

    def record_concern(self, concern_key: str) -> None:
        if concern_key in CONCERN_LABELS and concern_key not in self.stated_concerns:
            self.stated_concerns.append(concern_key)
        self.last_concern_mentioned = concern_key

    def record_preference(self, preference: str) -> None:
        if preference not in self.preferences_shared:
            self.preferences_shared.append(preference)

    def record_topic(self, topic: str) -> None:
        if topic not in self.discussed_topics:
            self.discussed_topics.append(topic)
        self.topic_counts[topic] = self.topic_counts.get(topic, 0) + 1

    def record_offer(self, offer_key: str) -> None:
        if offer_key in OFFER_LABELS and offer_key not in self.student_offers:
            self.student_offers.append(offer_key)

    def adjust_rapport(self, comfort_delta: int, trust_delta: int) -> None:
        self.comfort_level = max(5, min(100, self.comfort_level + comfort_delta))
        self.trust_level = max(5, min(100, self.trust_level + trust_delta))

    def snapshot(self) -> SessionMemorySnapshot:
        return SessionMemorySnapshot(
            emotional_state=self.emotional_state,
            comfort_level=self.comfort_level,
            trust_level=self.trust_level,
            stated_concerns=[CONCERN_LABELS.get(c, c) for c in self.stated_concerns],
            acknowledged_concerns=[CONCERN_LABELS.get(c, c) for c in self.acknowledged_concerns],
            student_offers=[OFFER_LABELS.get(o, o) for o in self.student_offers],
            preferences_shared=list(self.preferences_shared),
            discussed_topics=list(self.discussed_topics),
            repeat_student_questions=self.repeat_student_questions,
            margaret_refusals=self.margaret_refusals,
            refusal_respected=self.refusal_respected,
            is_paused=self.is_paused,
            pause_reason=self.pause_reason,
            escalated_to_trainer=self.escalated_to_trainer,
            rapport_history=list(self.rapport_history),
        )

    def build_memory_summary_for_llm(self) -> str:
        """Produce a strictly factual memory block for LLM prompting."""
        lines = [
            f"- Emotional state: {self.emotional_state}",
            f"- Comfort level: {self.comfort_level}/100 | Trust level: {self.trust_level}/100",
            f"- Student turns so far: {len(self.student_messages)}",
            f"- Margaret refusals so far: {self.margaret_refusals}",
            f"- Student respected refusal: {'yes' if self.refusal_respected else 'not yet observed'}",
        ]
        if self.stated_concerns:
            concerns_txt = "; ".join(CONCERN_LABELS.get(c, c) for c in self.stated_concerns)
            lines.append(f"- Concerns Margaret already stated in THIS session: {concerns_txt}")
        else:
            lines.append("- Concerns Margaret already stated in THIS session: none yet")

        if self.acknowledged_concerns:
            ack_txt = "; ".join(CONCERN_LABELS.get(c, c) for c in self.acknowledged_concerns)
            lines.append(f"- Concerns the student acknowledged: {ack_txt}")

        if self.student_offers:
            offers_txt = "; ".join(OFFER_LABELS.get(o, o) for o in self.student_offers)
            lines.append(f"- Practical options the student has offered: {offers_txt}")

        if self.preferences_shared:
            lines.append(f"- Preferences Margaret shared: {'; '.join(self.preferences_shared)}")

        if self.discussed_topics:
            lines.append(f"- Topics discussed: {', '.join(self.discussed_topics)}")

        if self.last_student_question_repeated:
            lines.append("- Note: The student just repeated a question they asked earlier.")

        if self.newly_addressed_concern:
            label = CONCERN_LABELS.get(self.newly_addressed_concern, self.newly_addressed_concern)
            lines.append(
                f"- Note: The student just addressed a concern Margaret raised earlier ({label}). "
                "Naturally refer back to having mentioned it earlier."
            )

        return "\n".join(lines)


class MemoryManager:
    """Manages isolated training sessions with TTL cleanup."""

    def __init__(self, ttl_minutes: int = 120) -> None:
        self._ttl = timedelta(minutes=ttl_minutes)
        self._lock = threading.RLock()
        self._sessions: dict[str, SessionRecord] = {}

    def _cleanup_expired(self) -> None:
        cutoff = datetime.now(timezone.utc) - self._ttl
        expired = [sid for sid, rec in self._sessions.items() if rec.updated_at < cutoff]
        for sid in expired:
            del self._sessions[sid]

    def create_session(self, display_label: Optional[str] = None) -> SessionRecord:
        with self._lock:
            self._cleanup_expired()
            session_id = uuid.uuid4().hex
            record = SessionRecord(session_id=session_id, display_label=display_label)
            self._sessions[session_id] = record
            return record

    def get_session(self, session_id: str) -> Optional[SessionRecord]:
        with self._lock:
            self._cleanup_expired()
            return self._sessions.get(session_id)

    def count_active(self) -> int:
        with self._lock:
            self._cleanup_expired()
            return sum(1 for rec in self._sessions.values() if not rec.ended)

    def extract_student_turn_facts(self, session: SessionRecord, student_text: str) -> None:
        """Update verified session memory from what the student actually said."""
        lower = student_text.lower()
        session.last_student_question_repeated = False
        session.newly_addressed_concern = None
        session.student_accepted_refusal_this_turn = False
        session.student_offers_this_turn = []
        session.shower_mentioned_this_turn = False

        # Detect repeated student questions against previous student messages.
        previous_student_msgs = [m.content for m in session.student_messages]
        if any(is_similar_question(student_text, prev) for prev in previous_student_msgs):
            session.repeat_student_questions += 1
            session.last_student_question_repeated = True

        # Topic tracking.
        shower_keywords = ("shower", "bath", "wash up", "get washed", "clean up")
        if any(kw in lower for kw in shower_keywords):
            session.record_topic("shower")
            session.shower_mentioned_this_turn = True

        if any(kw in lower for kw in ("tea", "earl grey", "drink", "cuppa", "kettle")):
            session.record_topic("tea")
            session.record_offer("tea_or_chat")
            session.student_offers_this_turn.append("tea_or_chat")

        if any(kw in lower for kw in ("garden", "flower", "florist", "rose", "book", "radio", "cardigan")):
            session.record_topic("personal_interests")

        if any(kw in lower for kw in ("slip", "fall", "rail", "grab bar", "mat", "chair", "seat", "safer", "safe", "steady", "balance")):
            session.record_topic("bathroom_safety")
            session.record_offer("non_slip_safety")
            session.student_offers_this_turn.append("non_slip_safety")

        if any(kw in lower for kw in ("cold", "chilly", "warm towel", "warm up", "heater", "heating", "robe", "dressing gown", "warm bathroom")):
            session.record_topic("warmth")
            session.record_offer("warmth")
            session.student_offers_this_turn.append("warmth")

        if any(kw in lower for kw in ("privacy", "private", "door closed", "step out", "cover", "modest", "towel around", "curtain", "alone")):
            session.record_topic("privacy")
            session.record_offer("privacy_support")
            session.student_offers_this_turn.append("privacy_support")

        if any(kw in lower for kw in ("later", "afternoon", "evening", "tomorrow", "another time", "when you're ready", "when you are ready", "no rush", "take your time")):
            session.record_topic("timing_and_choice")
            session.record_offer("later_time")
            session.student_offers_this_turn.append("later_time")

        if any(kw in lower for kw in ("flannel", "washcloth", "sponge", "strip wash", "warm cloth", "freshen up", "top and tail", "basin")):
            session.record_topic("alternative_care")
            session.record_offer("alternative_wash")
            session.student_offers_this_turn.append("alternative_wash")

        if any(kw in lower for kw in ("temperature", "check the water", "test the water", "warm water")):
            session.record_topic("warmth")
            session.record_offer("water_temp")
            session.student_offers_this_turn.append("water_temp")

        # Check whether the student acknowledged a concern Margaret ACTUALLY stated earlier.
        concern_matchers = {
            "slipping": ("slip", "fall", "mat", "rail", "grab", "chair", "seat", "safer", "safe", "balance", "steady"),
            "cold": ("cold", "chilly", "warm", "towel", "heater", "heating", "robe", "gown", "draft", "draught"),
            "privacy": ("privacy", "private", "embarrass", "modest", "cover", "door", "step out", "alone", "respect your space"),
            "independence": ("choice", "decide", "your decision", "up to you", "control", "independent", "respect", "your terms"),
            "tired": ("tired", "rest", "energy", "exhausted", "later", "no rush", "take your time", "afternoon", "tomorrow"),
        }
        for concern in session.stated_concerns:
            if any(word in lower for word in concern_matchers.get(concern, ())):
                if concern not in session.acknowledged_concerns:
                    session.acknowledged_concerns.append(concern)
                    session.newly_addressed_concern = concern
                elif session.newly_addressed_concern is None:
                    session.newly_addressed_concern = concern

        # Detect respectful acceptance of Margaret's refusal.
        acceptance_patterns = (
            r"\bthat'?s (completely |totally |quite |perfectly )?(okay|ok|alright|fine)\b",
            r"\bno problem at all\b",
            r"\bi respect (your|that) (decision|choice|wish|wishes)\b",
            r"\byou don'?t have to\b",
            r"\bwe (can )?leave it for now\b",
            r"\bit'?s (completely |entirely |totally )?up to you\b",
            r"\byou (are|have) every right to say no\b",
            r"\bwe don'?t need to do it (today|right now)\b",
        )
        if session.margaret_refusals > 0 and any(re.search(pat, lower) for pat in acceptance_patterns):
            session.refusal_respected = True
            session.student_accepted_refusal_this_turn = True

        # Track whether student keeps pushing shower after Margaret has already declined.
        push_words = ("come on", "really should", "have to", "need to", "must", "let's go", "just have a", "quick shower")
        if (
            session.margaret_refusals > 0
            and session.shower_mentioned_this_turn
            and not session.student_accepted_refusal_this_turn
            and not any(o in session.student_offers_this_turn for o in ("later_time", "alternative_wash"))
            and (any(w in lower for w in push_words) or "?" not in lower)
        ):
            session.shower_requests_after_refusal += 1
