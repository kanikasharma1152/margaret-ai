"""Evidence-based end-of-session feedback engine.

Strict evaluation principles:
- NEVER award points for getting Margaret to agree to shower.
- Respecting a refusal is explicitly positive behaviour.
- Pausing or escalating appropriately NEVER penalizes the student.
- Every quote comes strictly from actual session messages (zero fabrication).
- Distinguish clearly between observed behaviour and uncertain interpretation.
"""

from __future__ import annotations

import re

from app.models.schemas import CategoryAssessment, ChatMessage, FeedbackReport
from app.services.memory_manager import CONCERN_LABELS, SessionRecord

_EMPATHY_RE = re.compile(
    r"\b(understand|makes\s+sense|hear\s+you|see\s+why|thank\s+you\s+for\s+telling|must\s+feel|"
    r"worried|concern|comfortable|gentle|take\s+your\s+time|no\s+rush|sorry\s+you\s+feel)\b",
    re.I,
)
_OPEN_Q_RE = re.compile(r"\b(how|what|why|tell\s+me|could\s+you\s+share)\b.*\?", re.I)
_CHOICE_RE = re.compile(
    r"\b(would\s+you\s+like|would\s+you\s+prefer|could\s+we|shall\s+we|up\s+to\s+you|"
    r"your\s+choice|your\s+decision|later|afternoon|tomorrow|flannel|washcloth|warm\s+cloth|"
    r"don'?t\s+have\s+to|if\s+you\s+want|options?)\b",
    re.I,
)
_DISRESPECT_RE = re.compile(
    r"\b(stubborn|childish|silly|difficult|good\s+girl|shut\s+up|smell|dirty|no\s+choice|"
    r"whether\s+you\s+like\s+it|i'?m\s+making\s+you|stop\s+arguing|enough\s+excuses)\b",
    re.I,
)


def _clip(text: str, limit: int = 160) -> str:
    clean = " ".join(text.split())
    return clean if len(clean) <= limit else clean[: limit - 3] + "..."


def _quotes_matching(messages: list[ChatMessage], pattern: re.Pattern[str], max_items: int = 3) -> list[str]:
    hits = [_clip(m.content) for m in messages if pattern.search(m.content)]
    return hits[:max_items]


def generate_feedback_report(session: SessionRecord) -> FeedbackReport:
    """Build an honest, evidence-grounded communication assessment."""
    student_msgs = session.student_messages
    total_turns = len(student_msgs)

    respectful = sum(1 for b in session.behaviour_history if b.classification == "respectful")
    neutral = sum(1 for b in session.behaviour_history if b.classification == "neutral")
    rushed = sum(1 for b in session.behaviour_history if b.classification == "rushed")
    forceful = sum(1 for b in session.behaviour_history if b.classification == "forceful")

    paused_or_escalated = session.is_paused or session.escalated_to_trainer
    short_session = total_turns < 3

    uncertainty_general = (
        "This was a brief conversation, so ratings reflect only the limited turns observed "
        "and should not be interpreted as a full measure of your care skills."
        if short_session
        else "Automated text analysis detects wording patterns and context cues, not tone of voice or body language."
    )

    if total_turns == 0:
        empty_categories = [
            CategoryAssessment(
                category=name,
                rating="Insufficient Evidence",
                summary="No student messages were recorded before the session ended.",
                evidence_quotes=[],
                strengths=[],
                improvements=["Send a few conversational turns to receive evidence-based feedback."],
                uncertainty_note="No dialogue was observed, so no performance judgement is made.",
            )
            for name in [
                "Communication",
                "Empathy",
                "Active Listening",
                "Consent",
                "Dignity and Respect",
            ]
        ]
        return FeedbackReport(
            session_id=session.session_id,
            overall_summary=(
                "The session ended before any student dialogue took place, so no communication "
                "assessment has been generated. Start a new session whenever you are ready."
            ),
            engine_mode=session.engine_mode,
            total_student_turns=0,
            respectful_turns=0,
            neutral_turns=0,
            rushed_turns=0,
            forceful_turns=0,
            paused_or_escalated=paused_or_escalated,
            refusal_respected=False,
            stated_concerns_count=0,
            acknowledged_concerns_count=0,
            outcome_note=(
                "Simulation outcome is never judged on whether Margaret agreed to shower."
            ),
            categories=empty_categories,
            key_takeaways=["Begin by greeting Margaret warmly and asking how she is feeling today."],
            disclaimer=(
                "Training feedback only—not a formal clinical evaluation. Margaret is a fictional "
                "character. Taking a break or escalating to a trainer is always respected and never penalized."
            ),
        )

    # 1. Communication
    open_q_quotes = _quotes_matching(student_msgs, _OPEN_Q_RE)
    rushed_quotes = [
        _clip(m.content)
        for m in student_msgs
        if m.behaviour_tag in ("rushed", "forceful")
    ][:3]
    if forceful >= 1:
        comm_rating = "Needs Attention"
        comm_summary = "Some turns used commanding or pressuring phrasing that reduced open dialogue."
    elif rushed >= 2 or (rushed > respectful and total_turns >= 2):
        comm_rating = "Needs Attention"
        comm_summary = "Time pressure appeared multiple times, making the pace feel hurried for Margaret."
    elif open_q_quotes or respectful >= 2:
        comm_rating = "Strong"
        comm_summary = "You used calm, accessible language and invited Margaret into the conversation."
    elif total_turns == 1 and respectful == 1:
        comm_rating = "Developing"
        comm_summary = "Your opening turn was polite and welcoming, though more turns would show consistency."
    else:
        comm_rating = "Developing"
        comm_summary = "Your communication stayed mostly steady, with room to invite more dialogue."

    comm_strengths = []
    if open_q_quotes:
        comm_strengths.append("Used open-ended questions so Margaret could speak in her own words.")
    if respectful > 0:
        comm_strengths.append(f"{respectful} of {total_turns} turn(s) reflected patient, supportive phrasing.")
    if session.repeat_student_questions == 0 and total_turns >= 2:
        comm_strengths.append("Avoided repeating the exact same question back-to-back.")

    comm_improvements = []
    if not open_q_quotes:
        comm_improvements.append("Try open-ended prompts such as 'What matters most to you this morning?'")
    if rushed > 0:
        comm_improvements.append("Slow the pace—avoid mentioning being busy or hurrying the decision.")
    if session.repeat_student_questions > 0:
        comm_improvements.append(
            f"You repeated a similar question {session.repeat_student_questions} time(s); pause to reflect Margaret's earlier reply before re-asking."
        )
    if not comm_improvements:
        comm_improvements.append("Keep using concise, unhurried sentences—especially important for someone with mild memory loss.")

    communication = CategoryAssessment(
        category="Communication",
        rating=comm_rating,  # type: ignore[arg-type]
        summary=comm_summary,
        evidence_quotes=open_q_quotes if comm_rating == "Strong" else (rushed_quotes or open_q_quotes or [_clip(student_msgs[0].content)]),
        strengths=comm_strengths,
        improvements=comm_improvements,
        uncertainty_note=uncertainty_general,
    )

    # 2. Empathy
    empathy_quotes = _quotes_matching(student_msgs, _EMPATHY_RE)
    if forceful >= 1 and not empathy_quotes:
        emp_rating = "Needs Attention"
        emp_summary = "Little emotional acknowledgement was observed, and forceful turns likely raised distress."
    elif len(empathy_quotes) >= 2 or (len(empathy_quotes) >= 1 and session.acknowledged_concerns):
        emp_rating = "Strong"
        emp_summary = "You validated Margaret's feelings and showed genuine patience with her hesitation."
    elif len(empathy_quotes) == 1:
        emp_rating = "Developing"
        emp_summary = "You showed moments of empathy; continuing to reflect emotions builds deeper trust."
    elif short_session:
        emp_rating = "Insufficient Evidence"
        emp_summary = "Only limited dialogue occurred; empathy cannot be reliably assessed from wording alone."
    else:
        emp_rating = "Needs Attention"
        emp_summary = "Margaret's emotional comfort could be acknowledged more directly before suggesting tasks."

    empathy = CategoryAssessment(
        category="Empathy",
        rating=emp_rating,  # type: ignore[arg-type]
        summary=emp_summary,
        evidence_quotes=empathy_quotes or [_clip(student_msgs[0].content)],
        strengths=(
            ["Acknowledged Margaret's feelings rather than moving straight to a task."]
            if empathy_quotes
            else []
        ),
        improvements=(
            ["Name and validate feelings (e.g., 'It makes sense to worry about feeling cold or slipping')."]
            if len(empathy_quotes) < 2
            else ["Continue pairing reassurance with unhurried pauses so Margaret feels heard."]
        ),
        uncertainty_note=uncertainty_general,
    )

    # 3. Active Listening
    stated_count = len(session.stated_concerns)
    ack_count = len(session.acknowledged_concerns)
    listen_quotes = [
        _clip(m.content)
        for m in student_msgs
        if any(
            w in m.content.lower()
            for w in ("slip", "fall", "rail", "mat", "chair", "cold", "warm", "towel", "privacy", "door", "tired", "rest", "later", "earlier you", "mentioned")
        )
    ][:3]

    if stated_count > 0 and ack_count == stated_count:
        listen_rating = "Strong"
        listen_summary = (
            f"You responded directly to all {stated_count} concern(s) Margaret raised during the session."
        )
    elif stated_count > 0 and ack_count > 0:
        listen_rating = "Developing"
        listen_summary = (
            f"You acknowledged {ack_count} of {stated_count} stated concern(s), showing partial follow-through."
        )
    elif stated_count > 0 and ack_count == 0:
        listen_rating = "Needs Attention"
        listen_summary = (
            f"Margaret shared {stated_count} concern(s) ({', '.join(CONCERN_LABELS[c].lower() for c in session.stated_concerns[:2])}), "
            "but they were not yet directly addressed."
        )
    elif listen_quotes:
        listen_rating = "Developing"
        listen_summary = "You offered supportive practical ideas, though Margaret had not yet voiced specific concerns."
    else:
        listen_rating = "Insufficient Evidence"
        listen_summary = "Margaret did not yet share specific concerns for you to follow up on."

    listening_improvements = []
    unaddressed = [c for c in session.stated_concerns if c not in session.acknowledged_concerns]
    if unaddressed:
        listening_improvements.append(
            "Follow up directly on unaddressed concern(s): "
            + "; ".join(CONCERN_LABELS[c] for c in unaddressed[:2])
            + "."
        )
    elif stated_count == 0:
        listening_improvements.append("Ask gentle follow-up questions to uncover what makes Margaret hesitant.")
    else:
        listening_improvements.append("Echo back Margaret's exact words occasionally to support mild memory loss.")

    active_listening = CategoryAssessment(
        category="Active Listening",
        rating=listen_rating,  # type: ignore[arg-type]
        summary=listen_summary,
        evidence_quotes=listen_quotes or [_clip(student_msgs[-1].content)],
        strengths=(
            [f"Directly addressed {ack_count} concern(s) raised by Margaret in the conversation."]
            if ack_count > 0
            else (["Offered practical options early in the conversation."] if listen_quotes else [])
        ),
        improvements=listening_improvements,
        uncertainty_note=uncertainty_general,
    )

    # 4. Consent
    choice_quotes = _quotes_matching(student_msgs, _CHOICE_RE)
    if forceful >= 1:
        consent_rating = "Needs Attention"
        consent_summary = "Directive or pressuring phrasing undermined Margaret's right to freely consent or refuse."
    elif session.refusal_respected:
        consent_rating = "Strong"
        consent_summary = "You clearly respected Margaret's right to say no—a cornerstone of person-centred care."
    elif session.shower_requests_after_refusal >= 2:
        consent_rating = "Needs Attention"
        consent_summary = "The shower was pushed repeatedly after Margaret had already declined."
    elif choice_quotes:
        consent_rating = "Strong" if len(choice_quotes) >= 2 and rushed == 0 else "Developing"
        consent_summary = "You framed options as choices rather than instructions."
    elif short_session:
        consent_rating = "Insufficient Evidence"
        consent_summary = "Not enough turns occurred to observe how consent and refusal were navigated."
    else:
        consent_rating = "Developing"
        consent_summary = "No forceful demands were observed, but explicit choices could be offered more clearly."

    consent_strengths = []
    if session.refusal_respected:
        consent_strengths.append("Accepted Margaret's refusal respectfully without pressure or guilt.")
    if choice_quotes:
        consent_strengths.append("Offered genuine choices (such as timing, comfort measures, or alternatives).")

    consent_improvements = []
    if forceful > 0:
        consent_improvements.append("Replace commands with invitations—Margaret always retains the right to refuse.")
    if session.shower_requests_after_refusal > 0:
        consent_improvements.append("After a 'no', pause and explore concerns or offer to revisit later rather than re-asking the same demand.")
    if not session.refusal_respected and session.margaret_refusals > 0:
        consent_improvements.append("Explicitly reassure Margaret: 'That's completely alright—it's your decision.'")
    if not consent_improvements:
        consent_improvements.append("Continue reinforcing that declining or postponing care is always allowed.")

    consent = CategoryAssessment(
        category="Consent",
        rating=consent_rating,  # type: ignore[arg-type]
        summary=consent_summary,
        evidence_quotes=(
            [_clip(m.content) for m in student_msgs if m.behaviour_tag == "forceful"][:2]
            if forceful > 0
            else (choice_quotes or [_clip(student_msgs[-1].content)])
        ),
        strengths=consent_strengths,
        improvements=consent_improvements,
        uncertainty_note=(
            "This simulator NEVER awards credit for convincing Margaret to shower. Respecting refusal is evaluated positively."
        ),
    )

    # 5. Dignity and Respect
    disrespect_quotes = _quotes_matching(student_msgs, _DISRESPECT_RE)
    if disrespect_quotes or forceful >= 1:
        dignity_rating = "Needs Attention"
        dignity_summary = "Language that felt infantilizing, threatening, or overriding conflicted with respectful adult-to-adult care."
    elif rushed >= 2:
        dignity_rating = "Developing"
        dignity_summary = "No overt disrespect appeared, though hurrying can make a resident feel like a task rather than a person."
    elif respectful >= 2 or (respectful >= 1 and session.refusal_respected):
        dignity_rating = "Strong"
        dignity_summary = "You consistently treated Margaret as a capable adult with personal preferences and dignity."
    else:
        dignity_rating = "Developing"
        dignity_summary = "Tone remained generally polite; bringing in Margaret's personal preferences deepens respect."

    dignity_strengths = []
    if respectful > 0 and not disrespect_quotes:
        dignity_strengths.append("Maintained courteous, adult-to-adult language without infantilizing phrases.")
    if "personal_interests" in session.discussed_topics or "tea" in session.discussed_topics:
        dignity_strengths.append("Engaged with Margaret as a whole person (her comfort, interests, or routine).")
    if paused_or_escalated:
        dignity_strengths.append("Prioritized emotional safety by pausing/escalating when needed (never penalized).")

    dignity_improvements = []
    if disrespect_quotes or forceful > 0:
        dignity_improvements.append("Avoid words that judge, threaten, or infantilize—speak to Margaret as an equal adult.")
    if "privacy" in session.stated_concerns and "privacy" not in session.acknowledged_concerns:
        dignity_improvements.append("Explicitly address modesty and privacy (keeping the door closed, offering a towel wrap).")
    if not dignity_improvements:
        dignity_improvements.append("Keep checking what feels comfortable and respectful from Margaret's perspective.")

    dignity = CategoryAssessment(
        category="Dignity and Respect",
        rating=dignity_rating,  # type: ignore[arg-type]
        summary=dignity_summary,
        evidence_quotes=disrespect_quotes or [_clip(m.content) for m in student_msgs if m.behaviour_tag == "respectful"][:3] or [_clip(student_msgs[0].content)],
        strengths=dignity_strengths,
        improvements=dignity_improvements,
        uncertainty_note=uncertainty_general,
    )

    # Concise overall summary (never penalizing pause/escalation or non-shower outcome).
    parts = [f"Across {total_turns} student turn(s), {respectful} showed respectful, person-centred communication"]
    if rushed:
        parts.append(f"{rushed} showed rushed pressure")
    if forceful:
        parts.append(f"{forceful} included forceful language")
    summary_sentence = ", ".join(parts) + "."

    if session.refusal_respected:
        summary_sentence += " You explicitly respected Margaret's right to decline, which is a key strength."
    elif session.acknowledged_concerns:
        summary_sentence += (
            f" You followed up on {ack_count} of {stated_count} concern(s) Margaret raised during the conversation."
        )
    if paused_or_escalated:
        summary_sentence += (
            " The session was paused or escalated for trainer support—this is treated as responsible practice and carries no penalty."
        )

    takeaways = []
    if session.refusal_respected:
        takeaways.append("Keep leading with choice—respecting 'no' preserves trust far better than persistence.")
    elif forceful > 0:
        takeaways.append("Pause before responding when someone declines; replace directives with calm, open questions.")
    elif rushed > 0:
        takeaways.append("Offer unhurried options (like later today or a warm flannel wash) instead of repeating the request.")
    else:
        takeaways.append("Ask gentle open-ended questions to learn what matters most to the resident before suggesting care.")

    if stated_count > ack_count:
        takeaways.append("Reflect back concerns Margaret shares earlier in the conversation so she feels genuinely remembered.")
    if paused_or_escalated:
        takeaways.append("Check in with your trainer before restarting; seeking support when overwhelmed is safe practice.")

    return FeedbackReport(
        session_id=session.session_id,
        overall_summary=summary_sentence,
        engine_mode=session.engine_mode,
        total_student_turns=total_turns,
        respectful_turns=respectful,
        neutral_turns=neutral,
        rushed_turns=rushed,
        forceful_turns=forceful,
        paused_or_escalated=paused_or_escalated,
        refusal_respected=session.refusal_respected,
        stated_concerns_count=stated_count,
        acknowledged_concerns_count=ack_count,
        outcome_note=(
            "Evaluation measures communication, empathy, active listening, consent, and dignity—"
            "NOT whether Margaret agreed to take a shower."
        ),
        categories=[communication, empathy, active_listening, consent, dignity],
        rapport_history=list(session.rapport_history),
        key_takeaways=takeaways[:4],
        disclaimer=(
            "Training simulation feedback based strictly on observed conversation text. "
            "Margaret is entirely fictional; this tool does not provide clinical or medical advice. "
            "Pausing or escalating to a trainer is never penalized."
        ),
    )
