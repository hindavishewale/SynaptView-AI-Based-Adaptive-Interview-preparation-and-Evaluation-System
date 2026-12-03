# SynaptView — AI-Based Adaptive Interview Preparation and Evaluation System

A full-stack interview coaching platform that records video answers, runs a fully local AI pipeline, and returns structured scores, emotion analysis, and an adaptive next question — no external API keys required.

---

## Features (Verified in Code)

- **AI Avatar** — speaks each question via Web Speech API TTS
- **Video recording** — browser MediaRecorder captures `.webm` answers
- **Local STT** — OpenAI Whisper (`base`) transcribes audio offline
- **Speech metrics** — WPM, pause count, filler words via librosa
- **Face emotion** — ViT (`trpakov/vit-face-expression`) — 7 emotions from video frames
- **Voice emotion** — Wav2Vec2 (`ehcalabres/wav2vec2-lg-xlsr`) — 4 emotion classes
- **Semantic scoring** — `sentence-transformers/all-MiniLM-L6-v2` vs expected answer (TF-IDF fallback)
- **LLM evaluation** — Ollama `qwen2.5:3b` rubric scoring + question generation (optional, falls back gracefully)
- **Adaptive engine** — difficulty adjusts per answer (score < 5 → easier, ≥ 8 → harder); targets weakest skill
- **10-phase evaluation engine** — communication, confidence, answer quality scores
- **Skill Reliability Score (SRS)** — 6-dimension weighted score across sessions
- **NLP analysis** — contradiction detection, behavioral consistency, recovery detection
- **Final report** — per-question breakdown, weakness patterns, weekly roadmap
- **Progress dashboard** — learning curve, skill gap, industry-adjusted scores

---

## Project Structure

```
SynaptView/
├── backend/
│   ├── cognix/
│   │   ├── ai_pipeline/        # Whisper, librosa, ViT, Wav2Vec2, Ollama, evaluation
│   │   ├── migrations/         # Django DB migrations
│   │   ├── adaptive_engine.py  # Question selection + difficulty adjustment
│   │   ├── models.py           # User, Profile, Session, Question, Answer, AnalysisResult
│   │   ├── views.py            # All API endpoints
│   │   ├── serializers.py
│   │   ├── api_urls.py
│   │   └── apps.py             # Model preloader at startup
│   ├── requirements.txt        # Core dependencies
│   ├── requirements_ai.txt     # AI/ML dependencies (Whisper, torch, transformers)
│   ├── .env.example
│   └── manage.py
│
└── frontend/
    ├── src/
    │   ├── pages/              # Landing, Login, Register, Dashboard, LiveInterview,
    │   │                       # Results, FinalReport, Profile, MyProgress, TechStack
    │   ├── components/         # Navbar, AIAvatar, ScoreCard, AlertBadge,
    │   │                       # EmotionChart, InterviewSetup
    │   └── api/client.js       # Axios + JWT interceptor
    ├── package.json
    └── tailwind.config.js
```

---

## Requirements

| Requirement | Version |
|-------------|---------|
| Python | 3.10+ |
| Node.js | 18+ |
| ffmpeg | In PATH |
| RAM | 8 GB minimum (16 GB recommended) |
| Browser | Chrome (MediaRecorder + Web Speech API) |
| Ollama | Optional — [https://ollama.com](https://ollama.com) |

---

## Installation & Run

### 1. Clone

```bash
git clone https://github.com/sanjivani-coe/CE-FinalYearProject-SynaptView-AI-Based-Adaptive-Interview-preparation-and-Evaluation-System.git
cd CE-FinalYearProject-SynaptView-AI-Based-Adaptive-Interview-preparation-and-Evaluation-System
```

### 2. Backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
pip install -r requirements_ai.txt

cp .env.example .env          # fill in SECRET_KEY

python manage.py makemigrations
python manage.py migrate
python manage.py runserver
```

Backend runs at `http://127.0.0.1:8000`

### 3. Frontend

```bash
cd frontend
npm install
npm start
```

Frontend runs at `http://localhost:3000`

### 4. Ollama (Optional — for AI-generated questions)

```bash
# Install from https://ollama.com then:
ollama pull qwen2.5:3b
# Ollama serves automatically after install
```

Without Ollama the system falls back to the static question bank and deterministic scoring — all other features work normally.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/register/` | Register with profile + optional resume |
| POST | `/api/login/` | JWT login |
| POST | `/api/logout/` | Blacklist refresh token |
| POST | `/api/start-interview/` | Create session + first question |
| GET | `/api/session-questions/:id/` | Current question for session |
| POST | `/api/submit-answer/` | Upload video → full AI analysis |
| GET | `/api/results/:id/` | Per-question analysis results |
| GET | `/api/final-report/:id/` | Full session report |
| GET | `/api/sessions/` | Past sessions list |
| GET/PUT | `/api/profile/` | User profile + stats |
| GET | `/api/progress/` | Cross-session analytics + SRS |

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env`:

```
SECRET_KEY=your-django-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5:3b
OLLAMA_TIMEOUT_SECONDS=8
```

---

## AI Pipeline Flow

```
Video upload (.webm)
    → ffmpeg extracts audio (.wav)
    → Whisper transcribes → text
    → librosa → WPM, pause count, filler words
    → ViT → face emotions (7 classes, sampled every 2s)
    → Wav2Vec2 → voice emotions (4 classes)
    → sentence-transformers → semantic similarity vs expected answer
    → Ollama qwen2.5:3b → rubric score + feedback (optional)
    → evaluation_engine → communication / confidence / answer_quality scores
    → adaptive_engine → next question (difficulty adjusted)
    → AnalysisResult saved to SQLite
```

---

## Scoring

| Score | Range | Formula |
|-------|-------|---------|
| Communication | 0–10 | WPM + filler + pause penalties |
| Confidence | 0–10 | Speech (40%) + Emotion (40%) + Content (20%) |
| Answer Quality | 0–10 | Structure + semantic similarity + Ollama rubric |
| Readiness | 0–100 | `(comm×0.30 + conf×0.35 + quality×0.35) × 10` |
| SRS | 0–10 | 6-dimension weighted score across sessions |

---

## Notes

- All AI models run **locally** — no data is sent to external services
- `media/answers/` and `media/resumes/` are excluded from the repository (user data)
- `db.sqlite3` is excluded — run migrations to create a fresh database
- Virtual environments (`venv/`) are excluded — install from `requirements.txt`
- AI model weights are downloaded automatically on first run from HuggingFace

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Tailwind CSS, Recharts, Axios |
| Backend | Django 4.2, Django REST Framework 3.15 |
| Auth | SimpleJWT |
| Database | SQLite |
| STT | OpenAI Whisper (base, local) |
| Speech metrics | librosa |
| Face emotion | ViT — trpakov/vit-face-expression |
| Voice emotion | Wav2Vec2 — ehcalabres/wav2vec2-lg-xlsr |
| Semantic NLP | sentence-transformers/all-MiniLM-L6-v2 |
| LLM | Ollama + qwen2.5:3b (local, optional) |
| Video | ffmpeg, MediaRecorder API |
| TTS | Web Speech API (browser) |
