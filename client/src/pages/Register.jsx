
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register(form.name, form.email, form.password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Create Account</h1>
        <p>Start your interview preparation journey.</p>

        {error && <p className="error-message">{error}</p>}

        <label>Full Name</label>
        <input name="name" value={form.name}
          onChange={handleChange} required />

        <label>Email</label>
        <input name="email" type="email" value={form.email}
          onChange={handleChange} required />

        <label>Password</label>
        <input name="password" type="password"
          value={form.password} onChange={handleChange}
          minLength={6} required />

        <button className="primary-btn" disabled={loading}>
          {loading ? "Creating account..." : "Register"}
        </button>

        <p>Already registered? <Link to="/login">Login</Link></p>
      </form>
    </div>
  );
};

export default Register;
