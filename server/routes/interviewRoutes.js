import express from "express";
import multer from "multer";
import protect from "../middleware/authMiddleware.js";
import {
  generateSessionQuestions,
  transcribeAudio,
  createInterview,
  getInterviewHistory,
  getInterviewById,
  getDashboardStats
} from "../controllers/interviewController.js";

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

router.use(protect);

router.post("/questions", generateSessionQuestions);
router.post("/transcribe", upload.single("audio"), transcribeAudio);
router.post("/", createInterview);
router.get("/history", getInterviewHistory);
router.get("/stats", getDashboardStats);
router.get("/:id", getInterviewById);

export default router;