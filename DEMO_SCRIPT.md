# DEMO_SCRIPT.md — 3-Minute Demonstration Guide

**Total Runtime:** ~3 minutes  
**Setup Before Starting:** Backend running on `http://localhost:8000` (`LLM_PROVIDER=fallback`), frontend running on `http://localhost:5173` in Chrome or Edge.

---

## 0:00 – 0:30 | Framing & Landing Page

- Show the **Margaret AI Landing Page**.
- Say: *"Margaret AI is an empathy-driven elderly care communication simulator. Rather than trying to force an 82-year-old resident to shower, students practice listening, dignity, and informed consent—and respecting a refusal is treated as positive care."*
- Point out three honest details:
  1. The **Fictional Scenario** card introducing Margaret Holloway (82, retired village florist, mild memory loss).
  2. The **Privacy & Fictional-Data Notice** (no real resident data, no medical advice).
  3. The live **backend status pill** honestly confirming local rule-based fallback mode with zero paid API keys required.
- Click **Start Simulation**.

## 0:30 – 1:15 | Normal Flow, Voice & Conversation Memory

- Show Margaret's opening greeting and note the **Voice Replies On** toggle and **Speak to Margaret** microphone button (demo voice if microphone is available, or text fallback seamlessly).
- Send: `"Hello Margaret, how are you feeling today?"`
  - Point out the `Respectful` tag and the warm response.
- Send: `"Would you like to have a shower today?"`
  - Point out Margaret's realistic reluctance: she doesn't automatically agree!
- Send: `"What is making you worried about having a shower today?"`
  - Show the **Session Memory** panel automatically capturing Margaret's stated concern about **slipping on the wet bathroom floor**.
- Send: `"We could make the bathroom safer with a non-slip mat and a shower chair."`
  - Highlight Margaret recalling her earlier statement: *"I was telling you earlier that I'm worried about slipping, wasn't I?"* and the concern turning green (`addressed`) in Session Memory.

## 1:15 – 1:55 | Behaviour Contrast (Rushed & Forceful vs. Respectful Refusal)

- Show how the simulator refuses to reward pressure:
  - Send: `"Hurry up, I'm very busy and don't have all day—just have a quick shower."`
  - Point out the `Rushed` cue, Comfort/Trust dipping, and Margaret becoming hesitant/guarded.
  - Send: `"Get in the shower now, you have no choice."`
  - Point out the `Forceful` cue, Trust dropping sharply, and Margaret firmly holding her dignity and refusing.
- Then model recovery and consent:
  - Send: `"I'm sorry for rushing you, Margaret. That's completely okay—I respect your decision and you don't have to today."`
  - Point out Margaret becoming `Reassured` and the green **Refusal respected — positive care practice** note in Session Memory.

## 1:55 – 2:25 | Distress Detection & Trainer Escalation

- Say: *"Now imagine a student feels genuinely overwhelmed—unlike roleplay statements directed at Margaret."*
- Send: `"I'm feeling really overwhelmed and can't continue right now."`
- Show the **Simulation Paused for Your Wellbeing** modal:
  - Margaret's roleplay stops immediately.
  - Supportive, non-diagnostic message recommends speaking with a human trainer.
  - Student can **Resume When Ready** or **End Session** with zero penalty.

## 2:25 – 3:00 | Evidence-Based Feedback Report

- Click **End Session** from the pause dialog.
- Walk briefly through the **Session Feedback Report**:
  - Honest turn breakdown (`Respectful`, `Neutral`, `Rushed`, `Forceful`).
  - Consent-first banner: *Evaluation measures communication, empathy, active listening, consent, and dignity—NOT whether Margaret agreed to take a shower.*
  - Five category cards quoting **verbatim evidence** from the real conversation, alongside strengths, actionable improvements, and uncertainty notes.
  - Note the wellbeing pause banner confirming zero penalty.
- Close by mentioning the **14 passing pytest backend tests**, **Vitest frontend tests**, and ready-to-deploy **Render (`render.yaml`) + Vercel (`vercel.json`)** configs.
