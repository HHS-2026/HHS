
import { useNavigate, useLocation } from "react-router-dom";

const menuItems = [
  { label: "Dashboard", path: "/admin/dashboard" },
  { label: "Companies", path: "/admin/companies" },
  { label: "Recruiters", path: "/admin/recruiters" },
  { label: "Candidates", path: "/admin/candidates" },
  { label: "Jobs", path: "/admin/jobs" },
  { label: "Projects", path: "/admin/projects" },
  { label: "Project Feedback", path: "/admin/project-feedback" },
  { label: "Plans", path: "/admin/plans" },
  { label: "Payments", path: "/admin/payments" },
  { label: "Applications", path: "/admin/applications" },
];

function AdminSidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <aside className="admin-sidebar">
      <div className="admin-brand">
        <h2>HHS</h2>
        <span>ADMIN PANEL</span>
      </div>

      <nav className="admin-navigation">
        <p className="admin-nav-heading">MAIN MENU</p>

        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;

          return (
            <button
              key={item.path}
              type="button"
              className={`admin-nav-item ${
                isActive ? "active" : ""
              }`}
              onClick={() => navigate(item.path)}
            >
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="admin-sidebar-footer">
        <span>Administrator</span>
        <small>HHS Management</small>
      </div>
    </aside>
  );
}

export default AdminSidebar;
