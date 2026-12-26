# DESIGN.md — Margaret AI Architecture & Design Brief

## 1. Purpose & Design Choices

**Margaret AI** is a human-centred elderly care communication simulator focused on **dignity, empathy, active listening, and informed consent** rather than task compliance.

- **Consent-First Pedagogy:** Conventional roleplay bots often score learners on "persuading" the persona to agree. Margaret AI explicitly forbids rewarding forced compliance; respecting a refusal is treated positively in both Margaret's response and the final assessment.
- **Visual Direction:** A calm healthcare SaaS palette—deep navy (`#1B2A4A`), warm ivory (`#F8F6F1`), soft sage (`#517565`), and muted blue (`#466685`)—paired with `Plus Jakarta Sans` for UI clarity and `Source Serif 4` for Margaret's voice, keeping the interface approachable, trustworthy, and free from distracting gradients or fake metrics.
- **Honest AI Transparency:** When no external LLM key is configured (or if an upstream API fails), the UI explicitly displays that the **local rule-based fallback engine** is active. It never presents fallback dialogue as live LLM output.
- **Wellbeing-First Safety:** Student distress detection distinguishes first-person overwhelm and explicit pause requests from ordinary roleplay statements directed at Margaret. Pausing stops roleplay immediately, recommends human trainer support, and never penalizes the student.

## 2. Technical Architecture

```text
Browser (React + TypeScript + Vite + Tailwind)
  ├── Web Speech API (STT) & SpeechSynthesis (TTS) + Text Fallback
  ├── LandingPage  →  SimulationPage  →  FeedbackPage
  └── REST Client (api.ts)
          │
          ▼  JSON over HTTPS (no API keys in frontend)
FastAPI Backend (Python 3.11 + Pydantic v2)
  ├── safety.py             Input sanitization, injection guard, privacy hints
  ├── distress_detector.py  Explicit pause + contextual distress check
  ├── memory_manager.py     Thread-safe isolated sessions + TTL eviction
  ├── behaviour_analyzer.py Context & negation-aware classification
  ├── conversation_engine.py Modular Gemini / OpenAI / Fallback engine
  ├── voice_support.py      Emotion-aligned rate/pitch guidance
  └── feedback_engine.py    Verbatim-evidence 5-category report
```

- **Session Isolation:** Each session receives a unique UUID with `RLock`-guarded state and automatic TTL expiration. No persistent database stores sensitive student dialogue unnecessarily.
- **Memory Integrity:** Margaret only recalls concerns, offers, and preferences recorded in the active session (e.g., recalling her slipping worry when safety measures are proposed later).
- **Zero-Paid-API Default:** Runs end-to-end with zero external API keys, subscriptions, or billing.

## 3. Limitations

- **In-Memory Session Store:** Restarting the backend clears active sessions (acceptable for ephemeral, privacy-minimized training prototypes; not yet multi-instance persistent).
- **Rule-Based Fallback Breadth:** The fallback engine reliably handles the shower-refusal scenario, concerns, memory recall, pacing cues, and respectful refusal, but naturally offers less open-ended improvisation than a live LLM.
- **Text-Only Automated Evaluation:** The behaviour analyzer and feedback engine inspect wording and session context; they cannot evaluate vocal warmth, facial expression, or physical posture.
- **Browser Voice Variability:** Web Speech API recognition availability depends on the user's browser and OS (best supported in Chromium browsers), and SpeechSynthesis voice quality varies by device.

## 4. Estimated Cost Structure per Session

Exact costs vary by deployment tier, region, and vendor plan; no fixed provider pricing is assumed here.

| Cost Component | Default Mode (`fallback`) | Optional LLM Mode (`gemini` / `openai`) |
| :--- | :--- | :--- |
| **Speech-to-Text & Text-to-Speech** | **Zero** — executed locally via browser Web Speech API / SpeechSynthesis | **Zero** — still browser-based |
| **Backend & Frontend Hosting** | Free-tier compatible (e.g., Vercel static frontend + Render Python web service) or low fixed monthly hosting cost split across all sessions | Same hosting footprint |
| **LLM API Usage (Optional)** | **Zero** — no external API calls | Pay-per-token API cost based on chosen provider, model, and prompt/history size (bounded by concise 1–3 sentence replies and a 12-message context window) |

## 5. Future Improvements

1. **Multi-Scenario Library:** Additional fictional residents (e.g., medication refusal, mealtime hesitation, evening agitation) with configurable care plans.
2. **Trainer Review Dashboard:** Opt-in, anonymized cohort reflection view allowing educators to review aggregated learning themes (never punitive scores).
3. **Optional Server-Side Whisper/TTS Plugin:** Plug-in transcription/voice synthesis option for browsers lacking Web Speech API support.
4. **Multilingual Care Practice:** Localized personas and culturally adapted care communication prompts.
5. **Redis Session Store:** Horizontal scaling with short-lived encrypted TTL storage for larger institutional deployments.
