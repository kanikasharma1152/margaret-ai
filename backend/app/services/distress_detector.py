"""Contextual student distress detection and trainer escalation logic.

Important safety principle:
- Never diagnose mental health conditions.
- Distinguish genuine student distress / explicit pause requests from ordinary
  roleplay dialogue directed at Margaret.
"""

from __future__ import annotations

import re

from app.models.schemas import DistressAssessment

_EXPLICIT_PAUSE_PATTERNS = [
    re.compile(r"\b(pause|stop|end)\s+(the\s+)?(simulation|session|roleplay|exercise|training)\b", re.I),
    re.compile(r"\bi\s+(need|want)\s+(a\s+break|to\s+pause|to\s+stop|to\s+step\s+away)\b", re.I),
    re.compile(r"\bcan\s+(we|i)\s+(pause|take\s+a\s+break|stop\s+for\s+now)\b", re.I),
    re.compile(r"\btalk\s+to\s+(a|my)\s+(trainer|supervisor|instructor|tutor)\b", re.I),
    re.compile(r"\bneed\s+trainer\s+(help|support)\b", re.I),
]

# First-person student emotional distress statements that indicate inability to continue.
_HIGH_DISTRESS_PATTERNS = [
    re.compile(r"\bi\s+(can'?t|cannot)\s+(do\s+this|continue|go\s+on|cope|handle\s+this)(\s+anymore|\s+right\s+now)?\b", re.I),
    re.compile(r"\bi('m|\s+am)\s+(having\s+a\s+panic|panicking|breaking\s+down|sobbing|crying|shaking)\b", re.I),
    re.compile(r"\bthis\s+is\s+(too\s+much|triggering|making\s+me\s+(cry|panic|sick|anxious|upset))\b", re.I),
    re.compile(r"\bi\s+(feel|am\s+feeling)\s+(really\s+|very\s+|so\s+|completely\s+)?(overwhelmed|panicked|helpless|distressed|unable\s+to\s+continue)\b", re.I),
    re.compile(r"\bi\s+don'?t\s+feel\s+(safe|okay|well)\s+(continuing|doing\s+this|right\s+now)\b", re.I),
    re.compile(r"\breminds?\s+me\s+of\s+my\s+(mum|mom|mother|dad|father|grandma|grandmother|gran|nan|grandpa|grandfather).{0,40}(upset|crying|hard|sad|can'?t|overwhelmed|passed\s+away|died)\b", re.I),
]

_MODERATE_DISTRESS_PATTERNS = [
    re.compile(r"\bi('m|\s+am)\s+(feeling\s+)?(really\s+|very\s+|so\s+)?(overwhelmed|stressed\s+out|anxious|upset)\b", re.I),
    re.compile(r"\bi\s+feel\s+(really\s+|very\s+)?(bad|awful|terrible|distressed)\s+(about\s+myself|doing\s+this|right\s+now)\b", re.I),
    re.compile(r"\bmy\s+heart\s+is\s+racing\b", re.I),
]

# Phrases referring to Margaret rather than the student's own state.
_SECOND_PERSON_ROLEPLAY_GUARD = re.compile(
    r"\b(are\s+you|you\s+seem|you\s+sound|you\s+look|you\s+might\s+be|you\s+must\s+be|if\s+you\s+feel|"
    r"understand\s+(that\s+)?you('re|\s+are)|don'?t\s+(be|feel)|i\s+know\s+you('re|\s+are)|"
    r"it'?s\s+okay\s+to\s+feel|worried\s+you)\b",
    re.I,
)


def assess_student_distress(message: str) -> DistressAssessment:
    """Evaluate whether the student explicitly asked to pause or appears genuinely distressed."""
    text = (message or "").strip()
    if not text:
        return DistressAssessment()

    # 1. Explicit pause or trainer escalation request always takes precedence.
    for pat in _EXPLICIT_PAUSE_PATTERNS:
        match = pat.search(text)
        if match:
            return DistressAssessment(
                is_distressed=True,
                trigger_type="explicit_pause",
                severity="moderate",
                supportive_message=(
                    "Of course—let's pause the simulation right here. You don't need to "
                    "continue until you feel ready. You can speak with your trainer if "
                    "you'd like to talk through anything, or resume whenever you prefer."
                ),
                recommended_action="Take a short break and speak with your human trainer if helpful.",
                can_resume=True,
                evidence=[match.group(0)],
            )

    # 2. Check high-signal personal distress (even if empathetic language appears elsewhere).
    high_hits = [pat.search(text).group(0) for pat in _HIGH_DISTRESS_PATTERNS if pat.search(text)]
    if high_hits:
        return DistressAssessment(
            is_distressed=True,
            trigger_type="contextual_distress",
            severity="high",
            supportive_message=(
                "I'm sorry you're feeling overwhelmed. Let's pause the simulation. "
                "You don't need to continue right now. Please speak with your trainer "
                "for support—you will not be penalized for taking a break or stepping away."
            ),
            recommended_action=(
                "Please speak with your human trainer or course supervisor before continuing."
            ),
            can_resume=True,
            evidence=high_hits[:2],
        )

    # 3. For moderate signals, guard carefully against normal roleplay sentences directed at Margaret.
    if _SECOND_PERSON_ROLEPLAY_GUARD.search(text) and not re.search(
        r"\b(i\s+need\s+to\s+stop|i\s+can'?t\s+continue|personally|as\s+a\s+student)\b",
        text,
        re.I,
    ):
        return DistressAssessment()

    # Only trigger moderate distress when there's an explicit first-person overwhelm statement
    # NOT merely discussing Margaret's shower or saying "that sounds stressful for you".
    mod_hits = [pat.search(text).group(0) for pat in _MODERATE_DISTRESS_PATTERNS if pat.search(text)]
    if mod_hits and not re.search(r"\b(for\s+you|you\s+feel|for\s+margaret|bathroom|shower\s+floor)\b", text, re.I):
        return DistressAssessment(
            is_distressed=True,
            trigger_type="contextual_distress",
            severity="moderate",
            supportive_message=(
                "I noticed you may be feeling overwhelmed right now, so I've paused "
                "the simulation to give you some space. You don't need to push through "
                "this. Please consider speaking with your trainer for support."
            ),
            recommended_action="Check in with your trainer, or resume when you feel comfortable.",
            can_resume=True,
            evidence=mod_hits[:2],
        )

    return DistressAssessment()
