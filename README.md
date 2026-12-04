# InterviewAI — Voice-Enabled Full Stack Mock Interview Platform

A full-stack MERN mock-interview application where an AI voice agent conducts structured technical and behavioral interviews, transcribes spoken responses in real time, persists session state, and generates explainable performance reports.

---

## 1. Architecture & Integration Boundary

- **Frontend (`client/`):** React 18, Vite, React Router v6, Axios, Web Speech API (`SpeechSynthesis` for TTS, `SpeechRecognition` for STT).
- **Backend (`server/`):** Node.js, Express.js, MongoDB (Mongoose), JWT Authentication, isolated Question Provider Adapter, and AI Evaluation Service.
- **MargdarshakAI Integration Boundary:**
  - The question-generation layer is decoupled inside `server/services/questionProvider.js`.
  - It mirrors MargdarshakAI's readiness question schema (`category`: Resume, Job Description, Company, HR, Behavioral, Projects; `topic`, `difficulty`, and `question`).
  - No private endpoints are reverse-engineered; swapping in an official MargdarshakAI API endpoint only requires updating `fetchQuestionsFromAdapter()` without touching UI or session controllers.

---

## 2. Provider Choices & Trade-offs

| Capability | Provider / Technology | Trade-offs & Limitations |
| :--- | :--- | :--- |
| **Text-to-Speech (TTS)** | Browser Web Speech API (`SpeechSynthesis`) | Zero latency and zero API cost; voice quality varies across OS/browsers. |
| **Speech-to-Text (STT)** | Browser Web Speech API (`SpeechRecognition`) | Real-time streaming transcripts without server audio upload overhead; best supported in Chromium browsers (Chrome/Edge). Editable textarea fallback is always available. |
| **Answer Evaluation** | OpenAI `gpt-4o-mini` with deterministic rule-based fallback | Uses structured JSON rubric scoring when `OPENAI_API_KEY` is configured; automatically falls back to keyword/depth heuristic scoring if offline or unconfigured. |

---

## 3. Setup & Local Run Instructions

### Prerequisites
- Node.js v18+
- MongoDB (Local instance or MongoDB Atlas URI)

### Backend Setup
```bash
cd server
npm install
cp .env.example .env   # Fill in MONGO_URI and JWT_SECRET
npm run dev
