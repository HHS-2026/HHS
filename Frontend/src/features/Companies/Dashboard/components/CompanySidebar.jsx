
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { ROUTES } from "../../../../routes";
import NeedAssistanceModal from "../../../../shared/components/NeedAssistanceModal";
import "../styles/CompanyDashboardPage.css";
const menuItems = [
  {
    label: "Dashboard",
    path: ROUTES.companyDashboard,
    icon: "▦",
  },
  {
    label: "My Jobs",
    path: ROUTES.companyJobs,
    icon: "▤",
  },
  {
    label: "Applications",
    path: ROUTES.companyApplications,
    icon: "▣",
  },
  {
    label: "Messages",
    path: ROUTES.companyMessages,
    icon: "✉",
  },
  {
    label: "Payment",
    path: ROUTES.companyPayment,
    icon: "◈",
  },
  {
    label: "Complete Profile",
    path: ROUTES.companyProfile,
    icon: "◉",
  },
];

function CompanySidebar() {

  const navigate = useNavigate();
  const [assistanceOpen, setAssistanceOpen] = useState(false);

const handleLogout = () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");
  navigate(ROUTES.login, { replace: true });
};
  return (
    <aside className="company-sidebar">
      <div className="company-sidebar-brand">
        <h2>HHS<span>.</span></h2>
        <p>COMPANY WORKSPACE</p>
      </div>

      <div className="company-sidebar-section">
        <p className="company-sidebar-label">MAIN MENU</p>

        <nav className="company-sidebar-nav">
          {menuItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.path}
              end={item.path === "/company/dashboard"}
              className={({ isActive }) =>
                `company-nav-link ${isActive ? "active" : ""}`
              }
            >
              <span className="company-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="company-sidebar-bottom">
        <div
          className="company-sidebar-help"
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
          <span>✦</span>
          <div>
            <strong>Need Assistance?</strong>
            <p>We're here to help.</p>
          </div>
        </div>
       <button
  type="button"
  className="company-logout-btn"
  onClick={handleLogout}
  title="Logout"
>
  <span className="company-logout-icon">↪</span>
  <span className="company-logout-label">Logout</span>
</button>
      </div>

      <NeedAssistanceModal
        isOpen={assistanceOpen}
        onClose={() => setAssistanceOpen(false)}
        role="company"
      />
    </aside>
  );
}

export default CompanySidebar;
