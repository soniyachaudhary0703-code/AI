import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Code2, Database, Brain, Server, Layers, CheckCircle2, Play, Sparkles
} from "lucide-react";

const availableTopics = [
  { name: "React.js", icon: Layers, description: "Hooks, Virtual DOM, state & performance" },
  { name: "JavaScript", icon: Code2, description: "Closures, Event Loop, async & prototypes" },
  { name: "Node.js", icon: Server, description: "Non-blocking I/O, streams & security" },
  { name: "Express.js", icon: Brain, description: "REST APIs, middleware & error handling" },
  { name: "MongoDB", icon: Database, description: "Schema design, indexing & aggregation" },
  { name: "SQL", icon: Database, description: "Joins, ACID transactions & normalization" },
  { name: "System Design", icon: Server, description: "Scalability, caching & API architecture" },
  { name: "DSA", icon: Code2, description: "Data structures & time/space trade-offs" },
  { name: "Behavioral", icon: Sparkles, description: "STAR method, ownership & conflict resolution" }
];

const Topics = () => {
  const navigate = useNavigate();
  const [selectedTopics, setSelectedTopics] = useState(["React.js", "Node.js"]);
  const [difficulty, setDifficulty] = useState("Medium");
  const [questionCount, setQuestionCount] = useState(5);
  const [targetRole, setTargetRole] = useState("Full Stack Developer");
  const [showSummary, setShowSummary] = useState(false);

  const toggleTopic = (topicName) => {
    setSelectedTopics((prev) =>
      prev.includes(topicName)
        ? prev.length > 1
          ? prev.filter((t) => t !== topicName)
          : prev
        : [...prev, topicName]
    );
  };

  const handleStartSession = () => {
    const config = {
      topics: selectedTopics,
      difficulty,
      questionCount: Number(questionCount),
      targetRole: targetRole.trim() || "Full Stack Developer"
    };
    sessionStorage.setItem("interviewConfig", JSON.stringify(config));
    // Clear any stale in-progress session
    localStorage.removeItem("activeInterviewSession");
    navigate("/interview");
  };

  return (
    <div className="setup-container">
      <div className="page-header">
        <p className="eyebrow">INTERVIEW CONFIGURATION</p>
        <h1>Configure Your Mock Interview</h1>
        <p>Select one or more skills, set difficulty, and review your session brief before starting.</p>
      </div>

      {/* Configuration Controls Bar */}
      <div className="config-panel">
        <div className="config-field">
          <label>Target Role</label>
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g., Full Stack Developer"
          />
        </div>

        <div className="config-field">
          <label>Difficulty Level</label>
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="All">Mixed (All Levels)</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        <div className="config-field">
          <label>Number of Questions</label>
          <select value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))}>
            <option value={3}>3 Questions (~5 mins)</option>
            <option value={5}>5 Questions (~10 mins)</option>
            <option value={7}>7 Questions (~15 mins)</option>
          </select>
        </div>
      </div>

      {/* Multi-Select Topics Grid */}
      <div className="topics-grid">
        {availableTopics.map(({ name, icon: Icon, description }) => {
          const isSelected = selectedTopics.includes(name);
          return (
            <div
              key={name}
              className={`topic-card selectable ${isSelected ? "selected" : ""}`}
              onClick={() => toggleTopic(name)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && toggleTopic(name)}
            >
              <div className="topic-card-top">
                <Icon size={26} />
                {isSelected && <CheckCircle2 size={20} className="check-icon" />}
              </div>
              <h3>{name}</h3>
              <p>{description}</p>
            </div>
          );
        })}
      </div>

      {/* Pre-Start Summary Bar / Modal */}
      {!showSummary ? (
        <div className="setup-footer">
          <p>
            Selected: <strong>{selectedTopics.join(", ")}</strong> • {difficulty} • {questionCount} Questions
          </p>
          <button className="primary-btn" onClick={() => setShowSummary(true)}>
            Review Interview Summary
          </button>
        </div>
      ) : (
        <div className="summary-box">
          <h3>Interview Session Summary</h3>
          <div className="summary-grid">
            <div>
              <span>Target Role</span>
              <strong>{targetRole || "Full Stack Developer"}</strong>
            </div>
            <div>
              <span>Topics ({selectedTopics.length})</span>
              <strong>{selectedTopics.join(", ")}</strong>
            </div>
            <div>
              <span>Difficulty</span>
              <strong>{difficulty}</strong>
            </div>
            <div>
              <span>Questions</span>
              <strong>{questionCount} Questions</strong>
            </div>
          </div>
          <p className="summary-note">
            Ensure your microphone is connected and browser audio is unmuted. You can repeat questions, skip, or end the interview anytime.
          </p>
          <div className="summary-actions">
            <button className="secondary-btn" onClick={() => setShowSummary(false)}>
              Edit Configuration
            </button>
            <button className="primary-btn" onClick={handleStartSession}>
              <Play size={17} /> Start Voice Interview
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Topics;