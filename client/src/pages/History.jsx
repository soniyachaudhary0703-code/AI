
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { History as HistoryIcon } from "lucide-react";
import api from "../services/api";

const History = () => {
  const [interviews, setInterviews] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/interviews/history")
      .then(({ data }) => setInterviews(data))
      .catch(() => setError("Unable to load interview history."));
  }, []);

  return (
    <div>
      <p className="eyebrow">YOUR PROGRESS</p>
      <h1>Interview History</h1>

      {error && <p className="error-message">{error}</p>}

      {interviews.length === 0 ? (
        <div className="empty-state">
          <HistoryIcon size={40} />
          <h3>No interviews yet</h3>
          <p>Your completed interviews will appear here.</p>
          <Link to="/topics" className="primary-btn">Start Practicing</Link>
        </div>
      ) : (
        <div className="recent-list">
          {interviews.map(item => (
            <div className="recent-item" key={item._id}>
              <div>
                <h3>{item.topic}</h3>
                <p>{new Date(item.createdAt).toLocaleString()}</p>
              </div>

              <div>
                <strong>{item.overallScore}%</strong>
                <br />
                <Link to={`/report/${item._id}`}>View Report</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default History;
