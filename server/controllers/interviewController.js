import Interview from "../models/Interview.js";
import { evaluateAnswer } from "../services/aiService.js";
import { fetchQuestionsFromAdapter } from "../services/questionProvider.js";

export const generateSessionQuestions = async (req, res) => {
  try {
    const { topics = [], difficulty = "All", count = 5 } = req.body;
    const questions = fetchQuestionsFromAdapter({ topics, difficulty, count });
    res.json({ questions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const tryDeepgram = async (buffer, contentType, apiKey) => {
  const dgResponse = await fetch(
    "https://api.deepgram.com/v1/listen?smart_format=true&language=en",
    {
      method: "POST",
      headers: {
        Authorization: `Token ${apiKey}`,
        "Content-Type": contentType
      },
      body: buffer
    }
  );

  if (!dgResponse.ok) {
    const errText = await dgResponse.text().catch(() => "");
    throw new Error(
      `Deepgram (${dgResponse.status}): ${errText || dgResponse.statusText}`
    );
  }

  const dgData = await dgResponse.json();
  return (
    dgData?.results?.channels?.[0]?.alternatives?.[0]?.transcript?.trim() || ""
  );
};

const tryWhisper = async (buffer, contentType, apiKey) => {
  const formData = new FormData();
  const ext = contentType.includes("ogg")
    ? "ogg"
    : contentType.includes("mp4")
      ? "mp4"
      : "webm";
  const blob = new Blob([buffer], { type: contentType });
  formData.append("file", blob, `answer.${ext}`);
  formData.append("model", "whisper-1");

  const oaiResponse = await fetch(
    "https://api.openai.com/v1/audio/transcriptions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`
      },
      body: formData
    }
  );

  if (!oaiResponse.ok) {
    const errText = await oaiResponse.text().catch(() => "");
    throw new Error(
      `Whisper (${oaiResponse.status}): ${errText || oaiResponse.statusText}`
    );
  }

  const oaiData = await oaiResponse.json();
  return (oaiData?.text || "").trim();
};

export const transcribeAudio = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
      return res.status(400).json({ message: "No audio file uploaded." });
    }

    const rawMime = req.file.mimetype || "audio/webm";
    const contentType = rawMime.split(";")[0].trim() || "audio/webm";
    const deepgramKey = process.env.DEEPGRAM_API_KEY?.trim();
    const openaiKey = process.env.OPENAI_API_KEY?.trim();

    if (!deepgramKey && !openaiKey) {
      return res.status(400).json({
        message:
          "No Speech-to-Text API key configured on server. Add DEEPGRAM_API_KEY or OPENAI_API_KEY in server/.env to convert recorded voice into text."
      });
    }

    const errors = [];

    if (deepgramKey) {
      try {
        const transcript = await tryDeepgram(
          req.file.buffer,
          contentType,
          deepgramKey
        );
        return res.json({ transcript });
      } catch (err) {
        console.error("[transcribeAudio] Deepgram error:", err.message);
        errors.push(err.message);
      }
    }

    if (openaiKey) {
      try {
        const transcript = await tryWhisper(
          req.file.buffer,
          contentType,
          openaiKey
        );
        return res.json({ transcript });
      } catch (err) {
        console.error("[transcribeAudio] Whisper error:", err.message);
        errors.push(err.message);
      }
    }

    return res.status(502).json({
      message: `Transcription failed: ${errors.join(" | ")}`
    });
  } catch (error) {
    console.error("[transcribeAudio] Unexpected error:", error);
    res.status(500).json({ message: error.message });
  }
};

export const createInterview = async (req, res) => {
  try {
    const { topic, config, answers } = req.body;

    if (!topic || !Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ message: "Topic and answers are required" });
    }

    const evaluatedAnswers = await Promise.all(
      answers.map(async (item) => {
        const result = await evaluateAnswer(
          item.question,
          item.answer,
          item.skipped
        );
        return {
          question: item.question,
          category: item.category || "Technical",
          difficulty: item.difficulty || "Medium",
          answer: item.answer || "",
          skipped: Boolean(item.skipped),
          reliable: result.reliable,
          score: result.score,
          feedback: result.feedback,
          technicalScore: result.technicalScore,
          communicationScore: result.communicationScore
        };
      })
    );

    const attempted = evaluatedAnswers.filter((a) => !a.skipped);
    const divisor = attempted.length || 1;

    const average = (key) =>
      attempted.length === 0
        ? 0
        : Math.round(
            attempted.reduce((sum, item) => sum + item[key], 0) / divisor
          );

    const overallScore = average("score");
    const technicalScore = average("technicalScore");
    const communicationScore = average("communicationScore");

    const interview = await Interview.create({
      user: req.user._id,
      topic,
      config,
      answers: evaluatedAnswers,
      overallScore,
      technicalScore,
      communicationScore,
      strengths:
        overallScore >= 70
          ? ["Strong conceptual clarity", "Well-structured verbal responses"]
          : attempted.length > 0
            ? [
                "Completed session with clear attempt",
                "Baseline understanding demonstrated"
              ]
            : ["Session initialized"],
      improvements:
        overallScore < 70
          ? [
              "Include concrete real-world project examples",
              "Elaborate on system trade-offs and edge cases"
            ]
          : ["Practice system design scalability scenarios"]
    });

    res.status(201).json({
      message: "Interview evaluated successfully",
      interview
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getInterviewHistory = async (req, res) => {
  try {
    const interviews = await Interview.find({ user: req.user._id }).sort({
      createdAt: -1
    });
    res.json(interviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getInterviewById = async (req, res) => {
  try {
    const interview = await Interview.findOne({
      _id: req.params.id,
      user: req.user._id
    });
    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }
    res.json(interview);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    const interviews = await Interview.find({ user: req.user._id }).sort({
      createdAt: -1
    });
    const total = interviews.length;
    const averageScore = total
      ? Math.round(
          interviews.reduce((sum, item) => sum + item.overallScore, 0) / total
        )
      : 0;

    res.json({
      totalInterviews: total,
      averageScore,
      bestScore: total
        ? Math.max(...interviews.map((item) => item.overallScore))
        : 0,
      recentInterviews: interviews.slice(0, 5)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default {
  generateSessionQuestions,
  transcribeAudio,
  createInterview,
  getInterviewHistory,
  getInterviewById,
  getDashboardStats
};