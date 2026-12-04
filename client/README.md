# AI Mock Interview Platform

An AI-powered mock interview application built using the MERN stack. It allows candidates to practice interviews through voice-based interactions, answer submissions, and performance evaluation.

## 1. Setup Instructions

### Prerequisites

- Node.js (v18 or above)
- npm
- MongoDB database
- Git

### Clone the Repository

```bash
git clone https://github.com/soniyachaudhary0703-code/AI.git
cd AI
```

### Backend Setup

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory and configure the required environment variables.

Start the backend:

```bash
npm run dev
```

### Frontend Setup

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the local URL provided by Vite in your browser.

## 2. Environment Variables

Environment variables are used to configure the application securely.

### Server Environment Variables

```env
PORT=5000
MONGO_URI=<YOUR_MONGODB_CONNECTION_STRING>
JWT_SECRET=<YOUR_JWT_SECRET>
LLM_API_KEY=<YOUR_LLM_API_KEY>
```

### Client Environment Variables

```env
VITE_API_URL=<YOUR_BACKEND_API_URL>
```

**Security:** Never commit actual API keys, database credentials, or secret values to GitHub.

Only retain variables that are actually used by the application.

## 3. Architecture Overview

The application follows a client-server architecture with separate frontend, backend, database, and AI/voice processing responsibilities.

### Frontend

- Built with React.js and Vite.
- Provides interview configuration and user interface.
- Manages interview states and navigation.
- Handles microphone access and voice interactions.
- Displays questions, transcripts, and evaluation results.
- Communicates with backend APIs.

### Backend

- Built using Node.js and Express.js.
- Handles REST API requests.
- Manages authentication and interview operations.
- Coordinates answer processing and evaluation.
- Connects the application to MongoDB.

### Database

- MongoDB is used for persistent storage.
- Mongoose manages database schemas and models.
- Stores user and interview-related information.

### AI and Voice Processing

- STT converts spoken responses into text.
- TTS converts interview questions into speech.
- LLM-based evaluation can analyze candidate responses and generate feedback through a provider integration or adapter.

## 4. API Routes

The backend exposes REST APIs for authentication, interview management, answer submission, and evaluation.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend status |
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/interviews` | Create an interview |
| GET | `/api/interviews/:id` | Get interview details |
| POST | `/api/interviews/:id/answers` | Submit interview answers |
| POST | `/api/interviews/:id/evaluate` | Evaluate responses |
| GET | `/api/interviews/:id/report` | Retrieve interview report |

*Note: These are documentation-level route examples. Final endpoint names and methods must match the implemented Express routes.*

## 5. Database Schema and Key Design Choices

MongoDB is used as the primary database because it supports flexible document structures suitable for interview sessions and responses.

### User Collection

Stores user account information.

- Name
- Email
- Password hash
- Created and updated timestamps

### Interview Collection

Stores interview session information.

- User reference
- Interview topics
- Difficulty level
- Number of questions
- Interview status
- Overall score
- Timestamps

### Interview Response Data

Stores candidate responses and evaluation information.

- Interview reference
- Question
- Answer transcript
- Evaluation score
- Feedback

### Key Design Choices

- Mongoose provides schema validation and structured data modeling.
- User and interview relationships are maintained using references.
- Passwords should be stored as hashes.
- Interview responses are associated with their respective sessions.
- Flexible document structures allow future improvements to evaluation and reporting.

*The collection names and fields should be aligned with the actual Mongoose models.*

## 6. TTS, STT, and LLM Provider Choices, Trade-offs, and Limitations

### Text-to-Speech (TTS)

TTS is responsible for reading interview questions aloud.

**Provider:** Browser Speech Synthesis API, if enabled in the current implementation.

**Advantages:**
- No separate audio-generation server is required.
- Easy integration with browser-based applications.
- Supports available system voices.

**Limitations:**
- Voice quality depends on browser and operating system.
- Available voices may differ between devices.
- Playback behavior can vary across browsers.

### Speech-to-Text (STT)

STT converts spoken candidate answers into text.

**Provider:** Browser Speech Recognition API, if enabled in the current implementation.

**Advantages:**
- Supports real-time voice input in compatible browsers.
- Reduces the need for manual typing.
- Simplifies the voice interview workflow.

**Limitations:**
- Browser compatibility is not universal.
- Microphone permissions are required.
- Recognition accuracy depends on accent, pronunciation, and background noise.
- Some implementations require an internet connection.

### Large Language Model (LLM)

LLM functionality is intended for intelligent question generation and candidate answer evaluation.

**Provider:** Configurable LLM integration.

**Advantages:**
- Can generate contextual feedback.
- Supports flexible interview evaluation.
- Can help assess technical answers.

**Limitations:**
- API usage may involve additional costs.
- Response time depends on provider availability.
- AI-generated feedback may contain inaccuracies.
- Rate limits and token limits may apply.

The exact provider and model should be documented according to the active implementation.

## 7. MargdarshakAI Question Flow Integration Boundary / Mock Adapter Assumptions

The application separates interview question delivery from the frontend interview interface.

This boundary allows the application to use either an official MargdarshakAI integration or a mock question provider.

### Integration Boundary

The question provider is responsible for supplying interview questions based on the selected configuration.

The interview application is responsible for:

- Starting and managing interview sessions.
- Displaying questions.
- Controlling question navigation.
- Handling Repeat and Skip actions.
- Capturing candidate responses.
- Managing interview progress.
- Submitting responses for evaluation.

### Mock Adapter Assumptions

If an official MargdarshakAI API is unavailable, a mock adapter can be used during development.

The mock adapter assumes:

- Questions are available based on selected topics.
- Questions can be categorized by difficulty.
- Questions are delivered sequentially.
- The interview controller manages the current question.
- Candidate answers are associated with the corresponding question.
- The frontend does not depend directly on a specific question provider.

### Integration Limitations

- A mock adapter is not an official MargdarshakAI integration.
- Official API access, authentication, request formats, and response formats must be confirmed before integration.
- Provider-specific implementation details should remain isolated from the interview workflow.

This design keeps the question delivery mechanism replaceable without requiring major changes to the frontend interview experience.

## 8. Deployment

### Frontend

Hosted on Vercel.

Live Application: https://ai-nine-flax-29.vercel.app/login

### Backend

Hosted on Render.

Backend URL: https://ai-yd0t.onrender.com

Production environment variables are configured separately through the deployment platforms.

## 9. Future Enhancements

- Official MargdarshakAI question flow integration.
- Improved speech recognition.
- Multilingual interview support.
- More detailed answer evaluation.
- Interview history and performance analytics.
- Enhanced voice interaction and error handling.

---

**Built with React.js, Node.js, Express.js, MongoDB, and JavaScript.**rfz