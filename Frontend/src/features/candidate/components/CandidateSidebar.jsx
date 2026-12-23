
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { ROUTES } from "../../../routes";
import NeedAssistanceModal from "../../../shared/components/NeedAssistanceModal";
import "./CandidateDashboard.css";

const menuItems = [
  {
    label: "Dashboard",
    icon: "▦",
    path: ROUTES.candidateDashboard,
  },
  {
    label: "My Resume",
    icon: "▤",
    path: "/candidate/dashboard/resume",
  },
  {
    label: "My Projects",
    icon: "▧",
    path: "/candidate/dashboard/projects",
  },
  {
  label: "My Applications",
  icon: "▣",
  path: ROUTES.candidateApplications,
},
{
  label: "My Internship",
  icon: "▤",
  path: ROUTES.candidateInternship,
},
  {
    label: "Projects by Company",
    icon: "▣",
    path: "/candidate/dashboard/company-projects",
  },
 {
  label: "Browse Jobs",
  icon: "⌕",
  path: ROUTES.candidateJobs,
},
{
  label: "Mock Interviews",
  icon: "◉",
  path: ROUTES.candidateMockInterviews,
},
  {
    label: "Messages",
    icon: "✉",
    path: "/candidate/dashboard/messages",
  },
  {
  label: "My Recommendations",
  icon: "✦",
  path: ROUTES.candidateRecommendations,
},
  {
    label: "Payment",
    icon: "◈",
    path: ROUTES.candidatePayment,
  },
  {
    label: "Account",
    icon: "⚙",
    path: "/candidate/dashboard/account",
  },
];

function CandidateSidebar() {
  const navigate = useNavigate();
  const [assistanceOpen, setAssistanceOpen] = useState(false);

 const handleLogout = () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");
  navigate(ROUTES.login, { replace: true });
};

  return (
    <aside className="candidate-sidebar">
      <div className="candidate-sidebar-brand">
        <h2>HHS<span>.</span></h2>
        <p>CANDIDATE PORTAL</p>
      </div>

      <div className="candidate-sidebar-section">
        <p className="candidate-sidebar-label">WORKSPACE</p>

        <nav className="candidate-sidebar-nav">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === ROUTES.candidateDashboard}
              className={({ isActive }) =>
                `candidate-nav-link ${isActive ? "active" : ""}`
              }
            >
              <span className="candidate-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="candidate-sidebar-bottom">
        <div
          className="candidate-sidebar-help"
          role="button"
          tabIndex={0}
          style={{ cursor: "pointer" }}
          onClick={() => setAssistanceOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setAssistanceOpen(true);
            }
          }}
        >
          <span>?</span>
          <div>
            <strong>Need Help?</strong>
            <p>Contact HHS Support</p>
          </div>
        </div>

        <button
          className="candidate-logout-btn"
          onClick={handleLogout}
        >
          <span>↪</span>
          Logout
        </button>
      </div>

      <NeedAssistanceModal
        isOpen={assistanceOpen}
        onClose={() => setAssistanceOpen(false)}
        role="candidate"
      />
    </aside>
  );
}

export default CandidateSidebar;
