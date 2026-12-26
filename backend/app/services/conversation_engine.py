"""Modular conversation engine for Margaret AI.

Supports:
- Google Gemini REST API (when LLM_PROVIDER=gemini and GEMINI_API_KEY is set)
- OpenAI-compatible REST API (when LLM_PROVIDER=openai and OPENAI_API_KEY is set)
- Honest, stateful, memory-aware rule-based fallback engine (zero paid APIs required)
"""

from __future__ import annotations

import logging
import re
from typing import Tuple

import httpx

from app.core.config import Settings
from app.core.safety import contains_prompt_injection
from app.models.schemas import BehaviourSignal, EmotionalState
from app.prompts.margaret_system_prompt import build_session_prompt
from app.services.memory_manager import CONCERN_LABELS, SessionRecord

logger = logging.getLogger(__name__)

# Ordered concern progression when Margaret gently opens up.
_CONCERN_ORDER = ["slipping", "cold", "privacy", "tired", "independence"]

_CONCERN_DISCLOSURES: dict[str, list[str]] = {
    "slipping": [
        "To be quite honest, I'm a little worried about slipping in there. Those tiles look awfully shiny when they're wet.",
        "Well, if I'm frank with you, my biggest worry is slipping on the bathroom floor. I'd hate to have a fall.",
    ],
    "cold": [
        "I always dread feeling cold when I step out, too. Once the chill gets into my shoulders, it takes ages to warm back up.",
        "And I do hate getting chilled afterwards. It's so cosy right here in my cardigan.",
    ],
    "privacy": [
        "It feels a bit awkward, dear. I've managed on my own for so many years, and I do like to keep my privacy.",
        "If I'm honest, it makes me feel rather self-conscious needing someone nearby in the bathroom.",
    ],
    "tired": [
        "I'm feeling a touch weary this morning. A shower just feels like rather a lot of effort right now.",
        "I didn't sleep brilliantly last night, so I'm a bit short on energy this morning.",
    ],
    "independence": [
        "I know people mean well, truly, but I've always looked after my own routine. I like having a say in how my day goes.",
        "At eighty-two, you still want to feel like the day belongs to you, you know?",
    ],
}

_CONCERN_MEMORY_RECALL: dict[str, str] = {
    "slipping": "That would help a great deal. I was telling you earlier that I'm worried about slipping, wasn't I?",
    "cold": "Oh, that does sound much nicer. I mentioned earlier how much I hate feeling cold afterwards, didn't I?",
    "privacy": "Thank you for thinking of that. I did tell you earlier that privacy matters a great deal to me, didn't I?",
    "tired": "That feels far more manageable. I said earlier that I'm rather tired this morning, didn't I?",
    "independence": "I really appreciate you asking rather than deciding for me. I mentioned earlier that keeping my own choice matters to me, didn't I?",
}


def _pick(options: list[str], seed: int) -> str:
    return options[seed % len(options)]


class ConversationEngine:
    """Generates believable, memory-consistent responses from Margaret."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def opening_line(self) -> str:
        return (
            "Oh, good morning, dear. Come on in—I'm just sitting here in the chair "
            "keeping cosy. How are you today?"
        )

    def engine_notice(self, engine_mode: str) -> str:
        if engine_mode == "llm_gemini":
            return f"Connected to Google Gemini ({self._settings.gemini_model})."
        if engine_mode == "llm_openai":
            return f"Connected to OpenAI-compatible model ({self._settings.openai_model})."
        if engine_mode == "fallback_after_llm_error":
            return (
                "External LLM provider was unavailable for this turn, so Margaret responded "
                "using the local rule-based fallback engine."
            )
        return (
            "Running honestly in local rule-based fallback mode (no external LLM API key "
            "configured, zero API cost)."
        )

    async def generate_reply(
        self,
        session: SessionRecord,
        student_text: str,
        behaviour: BehaviourSignal,
    ) -> Tuple[str, EmotionalState, str]:
        """Return (reply_text, new_emotional_state, engine_mode)."""
        # Keep Margaret safely in character even on prompt-injection attempts.
        if contains_prompt_injection(student_text):
            new_state: EmotionalState = "guarded"
            session.adjust_rapport(-2, -3)
            reply = (
                "Oh, I'm not quite sure what you mean by that, dear—it sounds rather "
                "technical for an old florist! Could we just talk properly?"
            )
            return reply, new_state, self._current_mode_label()

        # Pre-update emotional state & rapport based on context before LLM/fallback.
        target_state = self._update_emotional_trajectory(session, behaviour)

        provider = self._settings.active_provider
        if provider == "gemini":
            try:
                reply = await self._call_gemini(session, student_text, behaviour)
                self._sync_fallback_memory_from_reply(session, reply)
                return reply, target_state, "llm_gemini"
            except Exception as exc:  # pragma: no cover - exercised in error-handling tests
                logger.warning("Gemini request failed, falling back honestly: %s", exc)
                fallback_reply = self._generate_fallback_reply(session, student_text, behaviour, target_state)
                return fallback_reply, target_state, "fallback_after_llm_error"

        if provider == "openai":
            try:
                reply = await self._call_openai(session, student_text, behaviour)
                self._sync_fallback_memory_from_reply(session, reply)
                return reply, target_state, "llm_openai"
            except Exception as exc:  # pragma: no cover - exercised in error-handling tests
                logger.warning("OpenAI request failed, falling back honestly: %s", exc)
                fallback_reply = self._generate_fallback_reply(session, student_text, behaviour, target_state)
                return fallback_reply, target_state, "fallback_after_llm_error"

        reply = self._generate_fallback_reply(session, student_text, behaviour, target_state)
        return reply, target_state, "fallback_rule_based"

    def _current_mode_label(self) -> str:
        provider = self._settings.active_provider
        if provider == "gemini":
            return "llm_gemini"
        if provider == "openai":
            return "llm_openai"
        return "fallback_rule_based"

    def _update_emotional_trajectory(
        self, session: SessionRecord, behaviour: BehaviourSignal
    ) -> EmotionalState:
        """Adjust Margaret's trust, comfort, and emotional state realistically."""
        if behaviour.classification == "forceful":
            session.adjust_rapport(-16, -20)
            return "resistant"

        if behaviour.classification == "rushed":
            session.adjust_rapport(-8, -9)
            return "uncomfortable" if session.comfort_level < 48 else "guarded"

        if behaviour.classification == "respectful":
            comfort_gain = 6 if not session.student_accepted_refusal_this_turn else 10
            trust_gain = 7 if not session.student_accepted_refusal_this_turn else 11
            if session.newly_addressed_concern:
                comfort_gain += 5
                trust_gain += 5
            session.adjust_rapport(comfort_gain, trust_gain)

            if session.student_accepted_refusal_this_turn:
                return "reassured"
            if session.newly_addressed_concern:
                return "reassured"
            if session.trust_level >= 72:
                return "warm"
            return "calm"

        # Neutral turn: slight steadying if trust is good, otherwise hesitant after refusal.
        if session.margaret_refusals > 0 and session.comfort_level < 55:
            return "hesitant"
        return "calm" if session.trust_level >= 52 else "hesitant"

    def _sync_fallback_memory_from_reply(self, session: SessionRecord, reply: str) -> None:
        """If an LLM reply introduces a known concern or refusal, record it accurately."""
        lower = reply.lower()
        if any(w in lower for w in ("slip", "slipping", "fall", "wet floor", "wet tile")):
            session.record_concern("slipping")
        if any(w in lower for w in ("cold", "chilly", "chill", "freezing")):
            session.record_concern("cold")
        if any(w in lower for w in ("privacy", "private", "embarrass", "modest", "awkward")):
            session.record_concern("privacy")
        if any(w in lower for w in ("tired", "weary", "exhausted", "short on energy")):
            session.record_concern("tired")
        if any(w in lower for w in ("own choice", "own routine", "my decision", "independent")):
            session.record_concern("independence")
        if any(p in lower for p in ("don't think so", "rather not", "not today", "not right now", "do not want")):
            session.margaret_refusals += 1

    def _next_unshared_concern(self, session: SessionRecord) -> str | None:
        for key in _CONCERN_ORDER:
            if key not in session.stated_concerns:
                return key
        return None

    def _generate_fallback_reply(
        self,
        session: SessionRecord,
        student_text: str,
        behaviour: BehaviourSignal,
        state: EmotionalState,
    ) -> str:
        lower = student_text.lower()
        turn = len(session.student_messages) + 1

        # 1. Forceful communication: firm, dignified refusal—never rewards coercion.
        if behaviour.classification == "forceful":
            session.margaret_refusals += 1
            session.record_concern("independence")
            if "tell" in lower or "manager" in lower or "tea" in lower or "lunch" in lower or "dinner" in lower:
                return (
                    "Please don't threaten me or take away my little comforts. I am eighty-two "
                    "years old, not a child, and I will not be pushed into the bathroom."
                )
            responses = [
                "No, I won't be spoken to like that. I know you have a job to do, but I still deserve to be asked properly—not ordered about.",
                "I'm really quite uncomfortable with your tone. Please stop pushing me. I'm not getting in the shower when I'm being told I have no choice.",
                "Please step back for a moment. Speaking sharply only makes me dig my heels in. It's my body and my decision.",
            ]
            return _pick(responses, turn)

        # 2. Student respectfully accepts Margaret's refusal!
        if session.student_accepted_refusal_this_turn:
            if "tea" in lower:
                session.record_preference("Enjoys a calm cup of Earl Grey tea")
                return (
                    "Oh, bless you—that takes a weight off my mind. A cup of Earl Grey and "
                    "a quiet chat sounds much more my pace. Thank you for listening to me."
                )
            if session.stated_concerns:
                first = session.stated_concerns[0]
                label_hint = {
                    "slipping": "not rushing me past my worry about slipping",
                    "cold": "understanding how much I dread the cold",
                    "privacy": "respecting my privacy",
                    "tired": "letting me rest this morning",
                    "independence": "letting me decide for myself",
                }.get(first, "hearing me out")
                return (
                    f"Thank you, dear—truly. It means a great deal that you aren't forcing me "
                    f"and are {label_hint}. Maybe we can revisit it later when I feel up to it."
                )
            return (
                "Oh, thank you, dear. It's such a relief not to feel hurried or pushed. "
                "It really does mean a lot when someone respects my wishes."
            )

        # 3. Student repeated the same question again.
        if session.last_student_question_repeated:
            if session.shower_mentioned_this_turn and session.margaret_refusals > 0:
                if behaviour.classification == "rushed":
                    session.margaret_refusals += 1
                    return (
                        "You did ask me that just a moment ago, and it still makes me feel a bit "
                        "cornered. My answer hasn't changed—could we slow down and talk about what's bothering me?"
                    )
                return (
                    "I think you asked me that a moment ago, didn't you? Or perhaps I'm getting "
                    "myself muddled. I'm still not keen on a shower right now—did you hear what I was worried about?"
                )
            return (
                "Oh, you asked me that already, didn't you? Mind you, my own memory slips a "
                "bit these days too! I'm still quite alright here, thank you."
            )

        # 4. Rushed communication: Margaret becomes hesitant/uncomfortable and holds her boundary.
        if behaviour.classification == "rushed":
            if session.shower_mentioned_this_turn:
                session.margaret_refusals += 1
            if session.stated_concerns and session.last_concern_mentioned in session.stated_concerns:
                concern = session.last_concern_mentioned
                short_topic = {
                    "slipping": "slipping on the floor",
                    "cold": "getting chilled",
                    "privacy": "having my privacy",
                    "tired": "being worn out today",
                    "independence": "having a say in my own morning",
                }.get(concern, "what worries me")
                return (
                    f"I feel like you're in a terrible hurry, dear. I was trying to explain about "
                    f"{short_topic}, and being rushed only makes me want to stay right here."
                )
            responses = [
                "Oh, please slow down a little. I know you're busy, I truly do, but when I'm hurried I start feeling flustered and I'd rather just say no.",
                "I don't think I can think straight when we're rushing like this. Could we take a breath before talking about the shower?",
            ]
            return _pick(responses, turn)

        # 5. Student addresses a concern Margaret ACTUALLY raised earlier! (Real memory callback)
        if session.newly_addressed_concern:
            concern = session.newly_addressed_concern
            recall = _CONCERN_MEMORY_RECALL.get(concern, "")
            extra = self._optional_offer_reaction(session, turn)
            # Notice: Margaret warms up and becomes open to *discussing* options,
            # while still retaining full autonomy to decide or decline.
            if turn - session.last_margaret_memory_prompt_turn >= 3 and concern in session.stated_concerns:
                session.last_margaret_memory_prompt_turn = turn
                return f"{recall} {extra}".strip()
            return f"{recall} {extra}".strip()

        # 6. Warm greeting / asking how Margaret is feeling.
        if re.search(r"\b(how are you|how'?re you|how are you feeling|feeling today|hello|good morning|hi margaret)\b", lower) and not session.shower_mentioned_this_turn:
            if turn == 1:
                return (
                    "Oh, hello dear. I'm doing quite alright today, thank you—a little stiff in "
                    "the knees, perhaps, and happy to stay cosy in my chair. It's nice of you to stop by."
                )
            return (
                "I'm ticking along quite nicely, thank you for asking. Just enjoying the quiet "
                "morning. Did you have something on your mind?"
            )

        # 7. Small talk: tea, flowers, garden, books, radio.
        if "tea_or_chat" in session.student_offers_this_turn:
            session.record_preference("Loves a cup of Earl Grey tea")
            if session.margaret_refusals > 0:
                return (
                    "Oh, I'd love a cup of Earl Grey, thank you. It's much easier to think things "
                    "through over a warm cuppa instead of rushing straight to the bathroom."
                )
            return (
                "Oh, a cup of Earl Grey would be lovely—not too strong, just a splash of milk. "
                "You always make a better morning when you start with a cuppa."
            )

        if any(w in lower for w in ("flower", "florist", "garden", "rose", "book", "radio")):
            session.record_preference("Fondly remembers running a village flower shop")
            return (
                "Oh, bless you for asking! I ran the flower shop in the village for thirty-six "
                "years—daffodils in spring were always my favourite. It feels nice to talk about "
                "something besides timetables and chores."
            )

        # 8. Asking open-endedly what worries Margaret or what would help.
        if re.search(r"\b(worried|concern|worry|bothering|reason|afraid|scared|nervous|comfortable|help you feel|what matters|why don'?t you)\b", lower):
            next_concern = self._next_unshared_concern(session)
            if next_concern:
                session.record_concern(next_concern)
                return (
                    f"{_pick(_CONCERN_DISCLOSURES[next_concern], turn)} "
                    "Thank you for actually asking me instead of assuming."
                )
            if session.stated_concerns:
                first = session.stated_concerns[0]
                return (
                    f"Well, it's mostly what I mentioned before—{CONCERN_LABELS[first].lower()}. "
                    "Remind me, dear, what options did you have in mind?"
                )

        # 9. Offering practical alternatives or flexible timing even before Margaret mentions a concern.
        if "alternative_wash" in session.student_offers_this_turn:
            session.record_preference("Open to a gentle warm flannel wash as an alternative")
            return (
                "A warm flannel wash right here? Well, now that sounds much more manageable than "
                "a full shower this morning. I could keep my feet safely on the carpet and stay warm."
            )

        if "later_time" in session.student_offers_this_turn:
            if session.margaret_refusals > 0:
                return (
                    "Later this afternoon sounds far more sensible. Thank you for giving me a say "
                    "in the timing—remind me after lunch, would you, dear? My memory isn't what it was."
                )
            return (
                "Yes, leaving it until later suits me much better. Mornings always feel a bit "
                "rushed, and I'd rather take things at my own pace."
            )

        if "warmth" in session.student_offers_this_turn or "water_temp" in session.student_offers_this_turn:
            session.record_concern("cold")
            return (
                "Oh, warm towels straight off the radiator and checking the water first—you do "
                "think of the nice details, don't you? I'm not saying yes to a shower just yet, "
                "but that certainly makes me feel less wary about getting cold."
            )

        if "non_slip_safety" in session.student_offers_this_turn:
            session.record_concern("slipping")
            return (
                "A proper mat and a chair to sit on would put my mind at ease a little—I do "
                "worry about slipping on those wet tiles. I'd still like to decide when I'm ready, though."
            )

        if "privacy_support" in session.student_offers_this_turn:
            session.record_concern("privacy")
            return (
                "Keeping the door shut and stepping out when you can—I really appreciate that. "
                "It's hard enough feeling like you need help without losing all your privacy."
            )

        # 10. Shower mentioned for the first or subsequent time.
        if session.shower_mentioned_this_turn:
            session.margaret_refusals += 1
            if session.margaret_refusals == 1:
                return (
                    "Oh, I don't think so, dear. I'm quite comfortable right here in my chair. "
                    "Do I really need one today?"
                )
            next_concern = self._next_unshared_concern(session)
            if next_concern:
                session.record_concern(next_concern)
                if behaviour.classification == "respectful":
                    return (
                        f"Well, thank you for asking gently. {_pick(_CONCERN_DISCLOSURES[next_concern], turn)} "
                        "Perhaps we could talk about what would make things easier, or leave it for now?"
                    )
                return (
                    f"I'm still not sure about it today. {_pick(_CONCERN_DISCLOSURES[next_concern], turn)}"
                )
            return (
                "I know you're trying to look after me, dear, I truly do. "
                "I'd just rather not feel pushed into a shower right now—maybe you could tell me what choices I have?"
            )

        # 11. Subtle memory check-in if offers were already discussed.
        if session.student_offers and turn - session.last_margaret_memory_prompt_turn >= 4:
            session.last_margaret_memory_prompt_turn = turn
            offer_map = {
                "warmth": "we'd have warm towels ready",
                "non_slip_safety": "we could use a mat or shower chair",
                "privacy_support": "you'd keep the door closed for my privacy",
                "later_time": "we could leave it until later today",
                "alternative_wash": "I could just have a warm flannel wash",
                "tea_or_chat": "we might have a cup of tea first",
                "water_temp": "we'd check the water temperature first",
            }
            recent_offer = offer_map.get(session.student_offers[-1], "we had some other options")
            return (
                f"Forgive me, dear—my memory wanders a bit. Did you mention earlier that {recent_offer}? "
                "That sounded quite thoughtful."
            )

        # 12. Warm empathetic fallback without mentioning shower unnecessarily.
        if behaviour.classification == "respectful":
            return _pick(
                [
                    "That's very kind of you to say. It really helps when someone takes a moment to actually listen.",
                    "Oh, thank you, dear. You have a lovely, calm way about you—it puts me at ease.",
                    "I appreciate your patience with me. Not everyone slows down long enough to ask what I think.",
                ],
                turn,
            )

        return _pick(
            [
                "I see, dear. I'm listening—tell me a bit more about what you mean.",
                "Hmm, alright. I'm quite happy sitting here for a moment if you'd like to talk things through.",
                "Oh, fair enough. My thoughts go a bit slowly in the morning—what would you like to suggest?",
            ],
            turn,
        )

    def _optional_offer_reaction(self, session: SessionRecord, turn: int) -> str:
        """Follow up a memory recall naturally without forcing compliance."""
        if "alternative_wash" in session.student_offers_this_turn:
            return "A warm flannel wash sounds much kinder on my nerves today—I'd like to think about that."
        if "later_time" in session.student_offers_this_turn:
            return "Leaving it until later takes the pressure right off. You really are patient."
        if session.trust_level >= 72:
            return "I'm still not rushing to say yes right this second, mind you, though I do feel much more comfortable talking through options with you."
        return _pick(
            [
                "It's nice to know you actually heard me the first time.",
                "I'd like a moment to think about it—still my choice, of course—but thank you for listening.",
            ],
            turn,
        )

    async def _call_gemini(
        self,
        session: SessionRecord,
        student_text: str,
        behaviour: BehaviourSignal,
    ) -> str:
        system_instruction = build_session_prompt(
            session.build_memory_summary_for_llm(),
            f"Detected turn pattern: {behaviour.classification} ({', '.join(behaviour.indicators)}). {behaviour.context_note}",
        )
        contents = []
        for msg in session.messages[-12:]:
            if msg.role == "system":
                continue
            role = "user" if msg.role == "student" else "model"
            contents.append({"role": role, "parts": [{"text": msg.content}]})
        contents.append({"role": "user", "parts": [{"text": student_text}]})

        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self._settings.gemini_model}:generateContent"
        )
        payload = {
            "system_instruction": {"parts": [{"text": system_instruction}]},
            "contents": contents,
            "generationConfig": {"temperature": 0.7, "maxOutputTokens": 180},
        }
        async with httpx.AsyncClient(timeout=self._settings.llm_timeout_seconds) as client:
            resp = await client.post(
                url,
                params={"key": self._settings.gemini_api_key},
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
        text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
        if not text:
            raise ValueError("Empty response from Gemini")
        return text

    async def _call_openai(
        self,
        session: SessionRecord,
        student_text: str,
        behaviour: BehaviourSignal,
    ) -> str:
        system_instruction = build_session_prompt(
            session.build_memory_summary_for_llm(),
            f"Detected turn pattern: {behaviour.classification} ({', '.join(behaviour.indicators)}). {behaviour.context_note}",
        )
        messages = [{"role": "system", "content": system_instruction}]
        for msg in session.messages[-12:]:
            if msg.role == "system":
                continue
            role = "user" if msg.role == "student" else "assistant"
            messages.append({"role": role, "content": msg.content})
        messages.append({"role": "user", "content": student_text})

        url = f"{self._settings.openai_base_url.rstrip('/')}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self._settings.openai_api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": self._settings.openai_model,
            "messages": messages,
            "temperature": 0.7,
            "max_tokens": 180,
        }
        async with httpx.AsyncClient(timeout=self._settings.llm_timeout_seconds) as client:
            resp = await client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json()
        text = data["choices"][0]["message"]["content"].strip()
        if not text:
            raise ValueError("Empty response from OpenAI-compatible API")
        return text
