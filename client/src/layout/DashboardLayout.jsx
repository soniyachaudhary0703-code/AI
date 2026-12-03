
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Brain,
  History,
  LogOut,
  Mic
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <h2 className="brand">Interview<span>AI.</span></h2>

        <nav>
          <NavLink to="/dashboard">
            <LayoutDashboard size={19} /> Dashboard
          </NavLink>

          <NavLink to="/topics">
            <Brain size={19} /> Practice
          </NavLink>

          <NavLink to="/history">
            <History size={19} /> History
          </NavLink>
        </nav>

        <div className="sidebar-bottom">
          <p>{user?.name || "User"}</p>
          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <span>AI Mock Interview Platform</span>
          <span className="user-avatar">
            {user?.name?.charAt(0)?.toUpperCase()}
          </span>
        </header>

        <section className="page-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
};

export default DashboardLayout;
