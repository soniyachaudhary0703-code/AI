
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Brain, Trophy, Clock, Target, ArrowRight } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalInterviews: 0,
    averageScore: 0,
    bestScore: 0,
    recentInterviews: []
  });

  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/interviews/stats")
      .then(({ data }) => setStats(data))
      .catch(() => setError("Unable to load dashboard statistics."));
  }, []);

  return (
    <div>
      <div className="welcome-section">
        <div>
          <p className="eyebrow">YOUR PERSONAL INTERVIEW COACH</p>
          <h1>Welcome, {user?.name}!</h1>
          <p>Ready to improve your interview skills?</p>
        </div>

        <Link to="/topics" className="primary-btn">
          Start Interview <ArrowRight size={18} />
        </Link>
      </div>

      {error && <p className="error-message">{error}</p>}

      <div className="stats-grid">
        <div className="stat-card">
          <Brain />
          <p>Total Interviews</p>
          <h2>{stats.totalInterviews}</h2>
        </div>

        <div className="stat-card">
          <Target />
          <p>Average Score</p>
          <h2>{stats.averageScore}%</h2>
        </div>

        <div className="stat-card">
          <Trophy />
          <p>Best Score</p>
          <h2>{stats.bestScore}%</h2>
        </div>

        <div className="stat-card">
          <Clock />
          <p>Recent Activity</p>
          <h2>{stats.recentInterviews.length}</h2>
        </div>
      </div>

      <div className="section-heading">
        <h2>Recent Interviews</h2>
        <Link to="/history">View all</Link>
      </div>

      <div className="recent-list">
        {stats.recentInterviews.length === 0
          ? <p>No interviews yet. Start your first practice session!</p>
          : stats.recentInterviews.map(item => (
            <div className="recent-item" key={item._id}>
              <div>
                <h3>{item.topic}</h3>
                <p>{new Date(item.createdAt).toLocaleDateString()}</p>
              </div>
              <strong>{item.overallScore}%</strong>
            </div>
          ))
        }
      </div>
    </div>
  );
};

export default Dashboard;
