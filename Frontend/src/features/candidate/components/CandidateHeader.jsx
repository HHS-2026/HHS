import { useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "../../../routes";
import CandidateNotificationBell from "./CandidateNotificationBell";
import "./CandidateDashboard.css";

const pageTitles = {
  "/candidate/dashboard": "Dashboard",
  "/candidate/dashboard/resume": "My Resume",
  "/candidate/dashboard/projects": "My Projects",
  "/candidate/dashboard/company-projects": "Projects by Company",
  "/candidate/dashboard/messages": "Messages",
  "/candidate/dashboard/payment": "Payment",
  "/candidate/dashboard/account": "Account",
};

function CandidateHeader() {
  const location = useLocation();
  const navigate = useNavigate();

  const title = pageTitles[location.pathname] || "Dashboard";

  return (
    <header className="candidate-header">
      <div>
        <p className="candidate-header-breadcrumb">
          CANDIDATE PORTAL / {title.toUpperCase()}
        </p>
        <h1>{title}</h1>
      </div>

      <div className="candidate-header-actions">
        <CandidateNotificationBell />

        <button
          className="candidate-complete-profile-btn"
          onClick={() => navigate(ROUTES.candidateProfile)}
        >
          Complete Profile
          <span>→</span>
        </button>

        <div className="candidate-header-profile">
          <div className="candidate-header-avatar">C</div>
          <div>
            <strong>Candidate</strong>
            <span>Member</span>
          </div>
        </div>
      </div>
    </header>
  );
}

export default CandidateHeader;