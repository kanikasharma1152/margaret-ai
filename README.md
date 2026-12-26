# Margaret AI — Human-Centred Care Communication Simulator

**An Empathy-Driven Elderly Care Communication Training Simulator**

## Live Demo & Repository Links
- **Live Web App (Frontend — Vercel):** https://margaret-ai-bu1h.vercel.app
- **Live Backend API Docs (Render FastAPI):** https://margaret-ai-cide.onrender.com/docs
- **Health Check:** https://margaret-ai-cide.onrender.com/api/health
- **GitHub Repository:** https://github.com/kanikasharma1152/margaret-ai

> *Note: Render free-tier backend may take ~30 seconds to wake up on the very first request after idling.*

Margaret AI is a complete, full-stack conversational training web application designed for elderly care education. Students speak or type with **Margaret Holloway**, an entirely fictional 82-year-old retired village florist experiencing mild memory loss who is reluctant to take a shower.

The objective is **not** to convince Margaret to shower. The simulator evaluates **communication, empathy, active listening, consent, and personal dignity**—and explicitly rewards respecting Margaret's right to refuse.

> **Responsible AI & Privacy Notice:** Margaret is entirely fictional. This tool is a training simulation, not a real care service, and must never receive real resident names, personal health information, or sensitive medical records.

---

## Complete Feature Overview

### 1. Editorial Landing Page
- **Custom Photography:** Sunlit residential sitting room hero photo (`hero-sunlit-room.jpg`), dignified portrait of Margaret Holloway (`margaret-portrait.jpg`), and a calm tea & hands listening detail band (`care-listening-detail.jpg`).
- **Dual Theme System (Light / Dark):** Sun/Moon toggle in the navbar switches smoothly between the **Ivory Editorial (Light)** and **Warm Navy Twilight (Dark)** themes, persisted automatically in `localStorage`.
- **Live Backend Status Pill:** Honestly displays whether the backend is running in local rule-based fallback mode or connected to an optional LLM provider.
- **Learning Objectives & Privacy Notice:** Clearly introduces the 4 assessment pillars and fictional-data commitment.

### 2. Simulation Dashboard
- **Margaret's Live Profile & Emotion State:** Portrait card with speaking-ring animation, mood badge (*Calm, Warm, Reassured, Hesitant, Anxious, Guarded, Uncomfortable, Resistant, Paused*), and live **Comfort & Trust** meters.
- **Live Rapport Trend Chart:** Real-time SVG sparkline tracking how Comfort & Trust change across every turn.
- **Session Memory Panel:** Tracks only verified concerns Margaret actually shared (*slipping, cold, privacy, tired, independence*), marks them `(addressed)` when followed up, lists practical options offered, and shows a green badge when refusal is respected.
- **Interactive Voice + Text Chat:**
  - Browser Web Speech API (`SpeechRecognition`) speech-to-text with permission/error handling and seamless text fallback.
  - `SpeechSynthesis` voice playback with a **Voice Settings** panel (**voice picker dropdown** + **speaking pace slider `0.75×`–`1.25×`**) and non-overlapping audio cancellation.
  - **Live Coach Tips** toggle (`Coach Tips On / Off`) giving respectful, rushed, forceful, or neutral phrasing guidance after each turn.
  - **Practice Phrases Bar** (`Show practice phrases`) and **Starter Prompts** to fill realistic care responses with one click.
  - **Character Counter** (`0 / 1200`) and keyboard shortcuts (`Enter` to send, `Shift+Enter` for newline).
- **Wellbeing Safety Pause & Trainer Escalation:** Contextually detects genuine student overwhelm or explicit pause requests (while guarding against roleplay false positives directed at Margaret), immediately stops roleplay, recommends speaking with a human trainer, and never penalizes pausing.

### 3. Session Feedback Dashboard
- **Overall Summary & Turn Breakdown:** Counts of `Student Turns`, `Respectful`, `Neutral`, `Rushed`, and `Forceful` turns.
- **Consent-First & Zero-Penalty Banners:** Explicitly confirms scoring never rewards forcing a shower and pausing/escalating carries no penalty.
- **Full-Width Comfort & Trust Trajectory Chart:** Turn-by-turn SVG line chart colour-coded by communication behaviour.
- **5 Category Assessment Cards:** *Communication*, *Empathy*, *Active Listening*, *Consent*, and *Dignity and Respect* — each with verbatim quotes from the actual session, strengths, actionable improvements, and uncertainty notes.
- **Export & Print:**
  - **Print / Save PDF** button with clean `@media print` styling.
  - **Export `.md`** button to download the complete report and transcript as a Markdown file for trainer submission.
- **Expandable Full Session Transcript** and **Recent Local Practice History** (anonymous turn counts saved only in browser `localStorage`, never saving chat text).

---

## Project Structure

```text
margaret-ai/
├── start-margaret-ai.bat                 # One-click Windows launcher (backend + frontend)
├── backend/
│   ├── app/
│   │   ├── main.py                       # FastAPI app, CORS, exception handlers
│   │   ├── api/routes.py                 # REST endpoints
│   │   ├── core/config.py                # Env-based settings (Pydantic)
│   │   ├── core/safety.py                # Sanitization, injection guard, notices
│   │   ├── models/schemas.py             # Request/response/rapport Pydantic models
│   │   ├── prompts/margaret_system_prompt.py
│   │   └── services/
│   │       ├── conversation_engine.py    # Modular Gemini / OpenAI / fallback engine
│   │       ├── memory_manager.py         # Isolated session memory + rapport history
│   │       ├── behaviour_analyzer.py     # Context & negation-aware classifier + coach tips
│   │       ├── distress_detector.py      # Contextual student distress detection
│   │       ├── feedback_engine.py        # Evidence-based 5-category assessment
│   │       └── voice_support.py          # Emotion-synced voice guidance
│   ├── tests/
│   │   ├── conftest.py
│   │   └── test_margaret_api.py          # 14 tests covering all 12 QA scenarios
│   ├── pytest.ini
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/images/
│   │   ├── margaret-portrait.jpg         # Margaret Holloway portrait
│   │   ├── hero-sunlit-room.jpg          # Hero sitting room photograph
│   │   └── care-listening-detail.jpg     # Tea & hands detail photograph
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.tsx                # Branding, pause/end buttons, light/dark toggle
│   │   │   ├── MargaretProfile.tsx       # Portrait profile, mood, meters, trend, memory
│   │   │   ├── RapportChart.tsx          # Live SVG Comfort & Trust chart
│   │   │   ├── ChatWindow.tsx            # Chat, coach tips, practice phrases, counter
│   │   │   ├── MessageBubble.tsx         # Avatar bubbles, behaviour badges, replay
│   │   │   ├── VoiceControls.tsx         # Mic, voice toggle, voice picker, pace slider
│   │   │   ├── FeedbackCard.tsx          # Verbatim-evidence assessment card
│   │   │   └── SafetyAlert.tsx           # Wellbeing pause & trainer escalation modal
│   │   ├── pages/
│   │   │   ├── LandingPage.tsx
│   │   │   ├── SimulationPage.tsx
│   │   │   └── FeedbackPage.tsx          # Report, chart, Print/PDF, Export .md, history
│   │   ├── hooks/
│   │   │   ├── useSpeechRecognition.ts
│   │   │   └── useSpeechSynthesis.ts
│   │   ├── services/api.ts
│   │   ├── types/index.ts
│   │   ├── __tests__/                    # Component & full user-journey tests
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css                     # Ivory Editorial & Twilight Dark theme
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── vercel.json
│   └── .env.example
├── render.yaml                           # Render backend deployment blueprint
├── DESIGN.md                             # One-page architecture & cost design brief
├── DEMO_SCRIPT.md                        # 3-minute demonstration guide
└── .env.example
```

---

## Quick Start (How Anyone Can Open & Run This)

### Option A: One-Click on Windows
Double-click `start-margaret-ai.bat` inside the `margaret-ai` folder.
It will automatically create `.env` files if missing, start the FastAPI backend (`http://127.0.0.1:8000`) and React frontend (`http://127.0.0.1:5173`), and open the app in your browser. *(Requires Python 3.11+ and Node.js 20+ installed once, with `pip install -r backend/requirements.txt` and `npm install` inside `frontend/` run the first time.)*

### Option B: Manual Setup

#### 1. Backend (FastAPI)
```bash
cd backend
python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # Windows (use `cp .env.example .env` on macOS/Linux)

uvicorn app.main:app --reload --port 8000
```
- Health check: `http://127.0.0.1:8000/api/health`
- Interactive API docs: `http://127.0.0.1:8000/docs`

> Runs with **zero paid API keys** by default (`LLM_PROVIDER=fallback`). To enable Gemini or an OpenAI-compatible provider later, set `LLM_PROVIDER=gemini` (with `GEMINI_API_KEY`) or `LLM_PROVIDER=openai` (with `OPENAI_API_KEY`) in `backend/.env`. API keys are **never** exposed to the frontend.

#### 2. Frontend (React + Vite)
In a second terminal:
```bash
cd frontend
npm install
copy .env.example .env   # Windows (use `cp .env.example .env` on macOS/Linux)
npm run dev
```
Open `http://127.0.0.1:5173` in Chrome or Edge (for full Web Speech API support) or any modern browser (text fallback works everywhere).

---

## Running Tests & Build

```bash
# Backend tests (14 tests)
cd backend
pytest -v

# Frontend tests (5 tests)
cd frontend
npm test

# Production build
cd frontend
npm run build
```

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health and honest active provider status |
| `POST` | `/api/session/start` | Starts an isolated session and returns Margaret's profile & opening line |
| `POST` | `/api/chat` | Processes student message, runs distress/behaviour checks, updates memory & rapport |
| `POST` | `/api/session/pause` | Explicitly pauses the session for wellbeing / trainer support |
| `POST` | `/api/session/resume` | Resumes a paused session |
| `GET` | `/api/session/{session_id}` | Returns isolated transcript, memory, and rapport history |
| `POST` | `/api/session/end` | Ends the session and returns the 5-category evidence-based feedback report |

---

## Public Cloud Deployment (Share as a Live Link)

### Backend → Render
1. Push `margaret-ai` to GitHub.
2. In Render, select **New → Blueprint** (uses `render.yaml`) or **New → Web Service**:
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/health`
3. Set `CORS_ORIGINS` to your live Vercel frontend URL.

### Frontend → Vercel
1. Import the GitHub repository in Vercel:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Set `VITE_API_BASE_URL` to your live Render backend URL and deploy.
