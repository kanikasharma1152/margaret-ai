"""Voice synthesis guidance derived from Margaret's current emotional state."""

from app.models.schemas import EmotionalState, VoiceGuidance

_VOICE_PROFILES: dict[EmotionalState, tuple[float, float, str]] = {
    "calm": (0.92, 0.96, "warm, steady, and unhurried"),
    "warm": (0.93, 0.98, "gentle and welcoming"),
    "reassured": (0.91, 0.97, "soft, relieved, and appreciative"),
    "hesitant": (0.87, 0.94, "slightly slower and thoughtful"),
    "anxious": (0.85, 0.93, "careful and quietly worried"),
    "guarded": (0.88, 0.91, "reserved and measured"),
    "uncomfortable": (0.86, 0.90, "tense and quieter"),
    "resistant": (0.90, 0.89, "calm but firm and dignified"),
    "paused": (0.90, 0.95, "simulation paused"),
}


def build_voice_guidance(emotional_state: EmotionalState) -> VoiceGuidance:
    rate, pitch, hint = _VOICE_PROFILES.get(emotional_state, _VOICE_PROFILES["calm"])
    return VoiceGuidance(
        suggested_rate=rate,
        suggested_pitch=pitch,
        tone_hint=hint,
        preferred_lang="en-GB",
        browser_speech_note=(
            "Uses browser SpeechSynthesis with an English voice when available; "
            "text input and display work fully without audio support."
        ),
    )
