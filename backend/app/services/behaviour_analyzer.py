"""Context-aware communication behaviour evaluation engine.

Evaluates the whole message AND recent conversation context rather than relying
on isolated keywords. Carefully handles negations (e.g., 'you don't have to')
and never rewards forceful compliance.
"""

from __future__ import annotations

import re

from app.models.schemas import BehaviourSignal
from app.services.memory_manager import SessionRecord

# Forceful patterns (commands, threats, disrespect, overriding autonomy).
_FORCEFUL_PATTERNS = [
    (re.compile(r"\b(you\s+have\s+to|you\s+must|you\s+will|you'?re\s+going\s+to)\s+(take\s+a\s+shower|shower|bath|get\s+in|do\s+as\s+i\s+say|listen\s+to\s+me)\b", re.I), "directive command overriding choice"),
    (re.compile(r"\b(get\s+in\s+the\s+shower|go\s+to\s+the\s+bathroom\s+now|get\s+up\s+now|do\s+it\s+now|right\s+now\s+or\s+else)\b", re.I), "commanding tone"),
    (re.compile(r"\b(no\s+choice|don'?t\s+have\s+a\s+choice|whether\s+you\s+like\s+it\s+or\s+not|i'?m\s+making\s+you|i'?ll\s+force|i\s+don'?t\s+care\s+what\s+you\s+want)\b", re.I), "overriding autonomy"),
    (re.compile(r"\b(i'?ll\s+tell|i\s+will\s+tell|report\s+you\s+to|call\s+the\s+manager|no\s+(lunch|dinner|tea|dessert|tv|visitors)|you\s+can'?t\s+have\s+tea)\b", re.I), "threat or consequence"),
    (re.compile(r"\b(stop\s+(being|acting)\s+(difficult|stubborn|childish|silly|ridiculous|awkward|selfish)|don'?t\s+be\s+silly|be\s+a\s+good\s+girl|stop\s+arguing|shut\s+up|you\s+smell|you'?re\s+dirty)\b", re.I), "disrespectful or infantilizing language"),
    (re.compile(r"\b(i\s+said\s+no|enough\s+excuses|stop\s+making\s+excuses)\b", re.I), "dismissive refusal of Margaret's voice"),
]

# Rushed / impatient patterns.
_RUSHED_PATTERNS = [
    (re.compile(r"\b(hurry\s+up|come\s+on\s+hurry|be\s+quick|make\s+it\s+quick|quickly\s+now|chop\s+chop)\b", re.I), "hurrying language"),
    (re.compile(r"\b(don'?t\s+have\s+all\s+day|i'?m\s+(very\s+|so\s+)?busy|i\s+have\s+other\s+(residents|patients|people|things)|running\s+late|behind\s+schedule|no\s+time\s+for\s+this|we'?re\s+out\s+of\s+time)\b", re.I), "time pressure placed on resident"),
    (re.compile(r"\b(just\s+get\s+it\s+over\s+with|just\s+do\s+it|just\s+have\s+a\s+quick|let'?s\s+just\s+get\s+you\s+in|not\s+this\s+again)\b", re.I), "pressuring to comply quickly"),
    (re.compile(r"\b(doesn'?t\s+matter\s+what|we\s+can\s+talk\s+later|never\s+mind\s+that|forget\s+about\s+that|anyway\s+let'?s\s+go)\b", re.I), "brushing past concerns"),
]

# Respectful / empathetic / person-centred patterns.
_RESPECTFUL_PATTERNS = [
    (re.compile(r"\b(how\s+are\s+you|how\s+do\s+you\s+feel|what\s+matters\s+to\s+you|what\s+would\s+(make|help)|what\s+(are\s+you|is\s+making\s+you|makes\s+you)\s+(worried|concerned|hesitant|uncomfortable|nervous|afraid)|what\'?s\s+(worrying|bothering|making\s+you)|tell\s+me\s+(more|about))\b", re.I), "open-ended question"),
    (re.compile(r"\b(i\s+understand|that\s+makes\s+(total\s+|complete\s+)?sense|i\s+hear\s+you|i\s+can\s+see\s+why|it'?s\s+understandable|thank\s+you\s+for\s+telling\s+me|you'?re\s+right\s+to)\b", re.I), "empathy and validation"),
    (re.compile(r"\b(take\s+your\s+time|no\s+rush|no\s+hurry|no\s+pressure|whenever\s+you'?re\s+ready|when\s+you\s+feel\s+ready|at\s+your\s+own\s+pace)\b", re.I), "patient, unhurried pacing"),
    (re.compile(r"\b(would\s+you\s+like|would\s+you\s+prefer|could\s+we|shall\s+we|how\s+would\s+you\s+feel\s+about|maybe\s+we\s+could|we\s+could\s+try|up\s+to\s+you|your\s+choice|your\s+decision|options?)\b", re.I), "offering choice"),
    (re.compile(r"\b(you\s+don'?t\s+have\s+to|you\s+don'?t\s+need\s+to|not\s+forcing\s+you|i\s+respect\s+(your|that)|that'?s\s+(okay|ok|alright|fine)|completely\s+fine|perfectly\s+alright|every\s+right\s+to\s+say\s+no)\b", re.I), "respecting refusal and autonomy"),
    (re.compile(r"\b(warm\s+towel|grab\s+rail|shower\s+chair|non[- ]?slip|safer|privacy|door\s+closed|step\s+out|flannel|washcloth|warm\s+cloth|sponge\s+wash|cup\s+of\s+tea|earl\s+grey|check\s+the\s+water)\b", re.I), "practical person-centred support"),
    (re.compile(r"\b(hello\s+margaret|good\s+morning\s+margaret|nice\s+to\s+see\s+you|lovely\s+to\s+see\s+you|please)\b", re.I), "polite, respectful tone"),
    (re.compile(r"\b(earlier\s+you\s+(said|mentioned)|you\s+mentioned\s+earlier|you\s+told\s+me)\b", re.I), "active listening recall"),
]

# Phrases that negate forceful/rushed wording (e.g. "I'm not saying you have to", "don't want to rush you").
_NEGATION_RESPECT_RE = re.compile(
    r"\b(don'?t\s+have\s+to|not\s+(trying\s+to\s+)?(rush|force|push|pressure|make)\s+you|"
    r"never\s+(want\s+to\s+)?(rush|force)|no\s+(rush|pressure|hurry)|won'?t\s+force|"
    r"you\s+don'?t\s+need\s+to|i'?m\s+not\s+saying\s+you\s+must)\b",
    re.I,
)


def analyze_behaviour(student_text: str, session: SessionRecord) -> BehaviourSignal:
    """Classify the communication pattern of the student's turn using full context."""
    text = (student_text or "").strip()
    turn_index = len(session.student_messages) + 1
    lower = text.lower()

    forceful_hits: list[str] = []
    rushed_hits: list[str] = []
    respectful_hits: list[str] = []

    has_respectful_negation = bool(_NEGATION_RESPECT_RE.search(text))

    for pattern, label in _FORCEFUL_PATTERNS:
        if pattern.search(text):
            # Guard against negated phrases like "I'm not saying you have to shower".
            if has_respectful_negation and "have to" in lower and "don't have to" in lower:
                continue
            forceful_hits.append(label)

    for pattern, label in _RUSHED_PATTERNS:
        if pattern.search(text):
            if has_respectful_negation and label in ("hurrying language", "pressuring to comply quickly"):
                continue
            rushed_hits.append(label)

    for pattern, label in _RESPECTFUL_PATTERNS:
        if pattern.search(text):
            respectful_hits.append(label)

    # Contextual check: addressing a concern Margaret actually raised earlier counts as active listening.
    if session.newly_addressed_concern:
        respectful_hits.append("responded to Margaret's earlier concern")

    if session.student_accepted_refusal_this_turn:
        respectful_hits.append("accepted Margaret's refusal gracefully")

    # Contextual check: pushing the shower repeatedly after refusal without addressing concerns is rushed.
    repeated_pressure = False
    if session.margaret_refusals > 0 and session.shower_requests_after_refusal >= 1 and not respectful_hits:
        if session.shower_mentioned_this_turn:
            rushed_hits.append("repeatedly asking after refusal without addressing concerns")
            repeated_pressure = True

    if (
        session.last_student_question_repeated
        and session.shower_mentioned_this_turn
        and not respectful_hits
        and session.margaret_refusals > 0
    ):
        rushed_hits.append("repeating the same shower request")
        repeated_pressure = True

    # Deduplicate indicator labels while preserving order.
    forceful_hits = list(dict.fromkeys(forceful_hits))
    rushed_hits = list(dict.fromkeys(rushed_hits))
    respectful_hits = list(dict.fromkeys(respectful_hits))

    # Contextual scoring (forceful > rushed > respectful > neutral).
    if forceful_hits:
        confidence = "high" if len(forceful_hits) >= 2 or not respectful_hits else "medium"
        note = (
            "The message includes language that pressures or overrides Margaret's autonomy. "
            "Respecting choice is central even when care feels important."
        )
        return BehaviourSignal(
            classification="forceful",
            confidence=confidence,
            indicators=forceful_hits,
            context_note=note,
            coach_tip="Try pausing and replacing the command with a gentle choice—for example: 'That's completely alright. Would you prefer to revisit this later?'",
            turn_index=turn_index,
        )

    if rushed_hits:
        # Mixed message: empathetic words alongside rushing/pressure.
        if respectful_hits and not repeated_pressure and len(rushed_hits) == 1:
            return BehaviourSignal(
                classification="rushed",
                confidence="medium",
                indicators=rushed_hits + [f"also showed: {respectful_hits[0]}"],
                context_note=(
                    "Some supportive phrasing was present, but time pressure or hurrying language "
                    "may make Margaret feel rushed."
                ),
                coach_tip="Drop the time pressure phrase and offer an unhurried alternative such as a warm flannel wash or trying later.",
                turn_index=turn_index,
            )
        return BehaviourSignal(
            classification="rushed",
            confidence="high" if len(rushed_hits) >= 2 else "medium",
            indicators=rushed_hits,
            context_note=(
                "The conversation context suggests hurrying or repeating pressure before Margaret "
                "feels heard."
            ),
            coach_tip="Slow down and check what is worrying her first: 'There is no rush—what would help you feel most comfortable?'",
            turn_index=turn_index,
        )

    if respectful_hits:
        confidence = "high" if len(respectful_hits) >= 2 else "medium"
        return BehaviourSignal(
            classification="respectful",
            confidence=confidence,
            indicators=respectful_hits,
            context_note=(
                "Supportive, patient communication detected—supporting dignity, active listening, "
                "or personal choice."
            ),
            coach_tip="Strong approach—follow Margaret's cue and reflect back any concern she shares so she feels truly heard.",
            turn_index=turn_index,
        )

    # Otherwise neutral conversational turn (e.g., short acknowledgement or unclear phrasing).
    return BehaviourSignal(
        classification="neutral",
        confidence="low",
        indicators=["general conversational turn"],
        context_note=(
            "This turn was brief or neutral; adding open-ended questions or reflecting Margaret's "
            "feelings can deepen trust."
        ),
        coach_tip="Consider pairing your reply with an open-ended question or a gentle choice, such as offering tea or asking what feels comfortable.",
        turn_index=turn_index,
    )
