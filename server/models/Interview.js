import mongoose from "mongoose";

const interviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  topic: {
    type: String,
    required: true
  },
  config: {
    topics: [String],
    difficulty: { type: String, default: "Medium" },
    questionCount: { type: Number, default: 5 },
    targetRole: { type: String, default: "Full Stack Developer" }
  },
  answers: [{
    question: String,
    category: String,
    difficulty: String,
    answer: String,
    skipped: { type: Boolean, default: false },
    reliable: { type: Boolean, default: true },
    score: Number,
    technicalScore: Number,
    communicationScore: Number,
    feedback: String
  }],
  overallScore: { type: Number, default: 0 },
  technicalScore: { type: Number, default: 0 },
  communicationScore: { type: Number, default: 0 },
  evaluationCriteria: {
    type: [String],
    default: [
      "Technical Accuracy & Concept Coverage",
      "Depth & Practical Examples",
      "Clarity & Communication Structure",
      "Relevance to Question Prompt"
    ]
  },
  strengths: [String],
  improvements: [String],
  status: { type: String, default: "completed" }
}, { timestamps: true });

export default mongoose.model("Interview", interviewSchema);