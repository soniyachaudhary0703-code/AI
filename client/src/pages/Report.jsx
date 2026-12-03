import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Trophy, Target, Brain, ArrowLeft, Info, AlertTriangle } from "lucide-react";
import api from "../services/api";

const Report = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/interviews/${id}`)
      .then(({ data }) => setReport(data))
      .catch(() => setError("Unable to load report."));
  }, [id]);

  if (error) return <p className="error-message">{error}</p>;
  if (!report) return <div className="loader-wrapper"><div className="loader"></div><p>Loading performance report...</p></div>;

  return (
    <div className="report-container">
      <div className="report-top-nav">
        <button className="secondary-btn" onClick={() => navigate("/dashboard")}>
          <ArrowLeft size={17} /> Back to Dashboard
        </button>
        <span className="report-date">{new Date(report.createdAt).toLocaleString()}</span>
      </div>

      <div className="report-header">
        <Trophy size={38} />
        <p className="eyebrow">STRUCTURED PERFORMANCE REPORT</p>
        <h1>{report.config?.targetRole || "Mock Interview"} Assessment</h1>
        <p>Topics: <strong>{report.topic}</strong> • Difficulty: <strong>{report.config?.difficulty || "Medium"}</strong></p>
      </div>

      <div className="score-overview-grid">
        <div className="score-card">
          <h2>{report.overallScore}%</h2>
          <p>Overall Readiness Score</p>
        </div>

        <div className="stat-card">
          <Brain />
          <p>Technical Accuracy & Depth</p>
          <h2>{report.technicalScore}%</h2>
        </div>

        <div className="stat-card">
          <Target />
          <p>Clarity & Communication</p>
          <h2>{report.communicationScore}%</h2>
        </div>
      </div>

      {/* Explainable Evaluation Criteria */}
      <div className="report-section criteria-box">
        <h2><Info size={18} /> Evaluation Methodology & Criteria</h2>
        <p>Each response is evaluated across four dimensions:</p>
        <div className="criteria-tags">
          {(report.evaluationCriteria || [
            "Technical Accuracy",
            "Depth & Practical Examples",
            "Clarity & Structure",
            "Relevance to Prompt"
          ]).map((c, idx) => (
            <span key={idx} className="criteria-pill">{c}</span>
          ))}
        </div>
      </div>

      <div className="two-col-grid">
        <div className="report-section">
          <h2>Key Strengths</h2>
          {report.strengths.map((item, i) => (
            <p key={i} className="list-line">✓ {item}</p>
          ))}
        </div>

        <div className="report-section">
          <h2>Actionable Improvements</h2>
          {report.improvements.map((item, i) => (
            <p key={i} className="list-line">• {item}</p>
          ))}
        </div>
      </div>

      <div className="report-section">
        <h2>Question-by-Question Transcript & Feedback</h2>
        {report.answers.map((item, i) => (
          <div className="feedback-item" key={i}>
            <div className="feedback-header">
              <h3>{i + 1}. {item.question}</h3>
              <div className="feedback-badges">
                <span className="topic-tag">{item.category} • {item.difficulty}</span>
                {item.skipped ? (
                  <span className="badge-skipped">Skipped</span>
                ) : (
                  <strong className="score-badge">Score: {item.score}%</strong>
                )}
              </div>
            </div>

            <div className="transcript-box">
              <span>Captured Transcript:</span>
              <p>{item.answer ? `"${item.answer}"` : <em>No answer recorded.</em>}</p>
            </div>

            {!item.reliable && !item.skipped && (
              <p className="unreliable-warning">
                <AlertTriangle size={15} /> Low-confidence evaluation due to insufficient response length.
              </p>
            )}

            <p className="feedback-text"><strong>Evaluator Feedback:</strong> {item.feedback}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Report;