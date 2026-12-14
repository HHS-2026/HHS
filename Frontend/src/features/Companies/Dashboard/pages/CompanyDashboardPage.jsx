
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../../routes";
import "../styles/CompanyDashboardPage.css";

const dashboardCards = [
  {
    title: "My Jobs",
    description: "Create, manage and monitor your published job listings.",
    icon: "▤",
    buttonText: "Manage Jobs",
    path: ROUTES.companyJobs,
  },
  {
    title: "View Applications",
    description: "Review applications and manage candidates who applied.",
    icon: "▣",
    buttonText: "View Applications",
    path: ROUTES.companyApplications,
  },
  {
    title: "Complete Profile",
    description: "Update your company information and profile details.",
    icon: "◉",
    buttonText: "Update Profile",
    path: ROUTES.companyProfile,
  },
];

function CompanyDashboardPage() {
  const navigate = useNavigate();

  return (
    <section className="company-dashboard-content">
      <div className="company-welcome-section">
        <div>
          <p className="company-welcome-label">OVERVIEW</p>

          <h2>Welcome to Your Company Workspace</h2>

          <p>
            Manage your job opportunities, review applications,
            and keep your company profile up to date.
          </p>
        </div>
      </div>

      <div className="company-dashboard-section-heading">
        <div>
          <h2>Quick Actions</h2>
          <p>Choose what you want to manage today.</p>
        </div>
      </div>

      <div className="company-dashboard-cards">
        {dashboardCards.map((card) => (
          <article className="company-dashboard-card" key={card.title}>
            <div className="company-dashboard-card-icon">
              {card.icon}
            </div>

            <h3>{card.title}</h3>
            <p>{card.description}</p>

            <button
              type="button"
              onClick={() => navigate(card.path)}
            >
              {card.buttonText}
              <span>→</span>
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

export default CompanyDashboardPage;
