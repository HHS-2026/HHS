
import { useNavigate, useLocation } from "react-router-dom";

import {
  LayoutDashboard,
  Building2,
  Users,
  UserRound,
  BriefcaseBusiness,
  FolderKanban,
  MessageSquare,
  MessageCircle,
  CreditCard,
  ClipboardList,
  Video,
  UserCheck,
  CalendarCheck,
   GraduationCap,
} from "lucide-react";

const menuItems = [
  {
    label: "Dashboard",
    path: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Companies",
    path: "/admin/companies",
    icon: Building2,
  },
  {
    label: "Recruiters",
    path: "/admin/recruiters",
    icon: Users,
  },
  {
    label: "Candidates",
    path: "/admin/candidates",
    icon: UserRound,
  },
  {
    label: "Jobs",
    path: "/admin/jobs",
    icon: BriefcaseBusiness,
  },
  {
    label: "Projects",
    path: "/admin/projects",
    icon: FolderKanban,
  },
  {
    label: "Project Feedback",
    path: "/admin/project-feedback",
    icon: MessageSquare,
  },
  {
    label: "Plans",
    path: "/admin/plans",
    icon: CreditCard,
  },
  {
  label: "Payments",
  path: "/admin/payments",
  icon: CreditCard,
},
  {
    label: "Messages",
    path: "/admin/messages",
    icon: MessageCircle,
  },
  {
    label: "Applications",
    path: "/admin/applications",
    icon: ClipboardList,
  },
  {
  label: "Shortlist Requests",
  path: "/admin/shortlist-requests",
  icon: UserCheck,
},
{
  label: "Interview Requests",
  path: "/admin/interview-requests",
  icon: CalendarCheck,
},
{
  label: "Internship Requests",
  path: "/admin/internship-requests",
  icon: GraduationCap,
},
  {
  label: "Mock Interviews",
  path: "/admin/mock-interviews",
  icon: Video,
},
];

function AdminSidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const handleLogout = () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");
  navigate("/login", { replace: true });
};

  return (
    <aside className="admin-sidebar admin-mock-sidebar">

      <div className="admin-brand">
        <h2>HHS</h2>
        <span>ADMIN PANEL</span>
      </div>

      <nav className="admin-navigation">

        <p className="admin-nav-heading">MAIN MENU</p>

        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          return (
            <button
              key={item.path}
              type="button"
              title={item.label}
              aria-label={item.label}
              className={`admin-nav-item ${
                isActive ? "active" : ""
              }`}
              onClick={() => navigate(item.path)}
            >
              <Icon size={19} strokeWidth={1.8} />

              <span>{item.label}</span>
            </button>
          );
        })}
        <button
  type="button"
  title="Logout"
  aria-label="Logout"
  className="admin-logout-btn"
  onClick={handleLogout}
>
  <span className="admin-logout-icon">↪</span>
  <span className="admin-logout-label">Logout</span>
</button>

      </nav>

     <div className="admin-sidebar-footer">
  <span>Administrator</span>
  <small>HHS Management</small>
</div>

    </aside>
  );
}

export default AdminSidebar;
