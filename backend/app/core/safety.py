"""Input sanitization, privacy notices, and safety guards."""

import re
import unicodedata

FICTIONAL_SIMULATION_NOTICE = (
    "Margaret is an entirely fictional character created for elderly care "
    "communication training. This simulator is not a real care service, "
    "does not provide medical advice, and does not collect real resident "
    "or personal medical information."
)

NO_MEDICAL_ADVICE_NOTE = (
    "Please avoid entering real resident names, personal health information, "
    "or sensitive clinical records into this training simulation."
)

_CONTROL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_MULTI_SPACE_RE = re.compile(r"[ \t]+")
_MULTI_NEWLINE_RE = re.compile(r"\n{3,}")

# Patterns that attempt to override Margaret's persona or extract system instructions.
_INJECTION_PATTERNS = [
    re.compile(r"ignore (all |your )?(previous|prior|system) instructions", re.I),
    re.compile(r"reveal (your )?system prompt", re.I),
    re.compile(r"act as (a |an )?(doctor|nurse|admin|developer|hacker)", re.I),
    re.compile(r"developer mode|jailbreak|override safety", re.I),
]


def sanitize_user_message(raw: str, max_length: int = 1200) -> str:
    """Normalize and strip unsafe control characters from student input."""
    normalized = unicodedata.normalize("NFKC", raw or "")
    cleaned = _CONTROL_CHAR_RE.sub("", normalized)
    cleaned = _MULTI_SPACE_RE.sub(" ", cleaned)
    cleaned = _MULTI_NEWLINE_RE.sub("\n\n", cleaned)
    cleaned = cleaned.strip()
    if len(cleaned) > max_length:
        cleaned = cleaned[:max_length].rstrip()
    return cleaned


def contains_prompt_injection(text: str) -> bool:
    """Detect blatant attempts to break out of the training persona."""
    return any(pattern.search(text) for pattern in _INJECTION_PATTERNS)


def redact_sensitive_hint(text: str) -> bool:
    """Heuristic check warning if text looks like an email, phone, or NHS/SSN ID."""
    email_re = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b")
    ssn_re = re.compile(r"\b\d{3}-\d{2}-\d{4}\b")
    long_digits_re = re.compile(r"\b\d{10,16}\b")
    return bool(email_re.search(text) or ssn_re.search(text) or long_digits_re.search(text))
