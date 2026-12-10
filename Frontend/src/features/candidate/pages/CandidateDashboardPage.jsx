
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import CandidateSidebar from "../components/CandidateSidebar";
import CandidateHeader from "../components/CandidateHeader";
import { getMyDashboardSummary } from "../services/candidateService";
import "../components/CandidateDashboard.css";

function CandidateDashboardPage() {
  const navigate = useNavigate();

  const [membership, setMembership] = useState({
    planTitle: "Free Plan",
    planDetail: "Your current HHS membership and project access.",
    projectAccess: "Free Projects",
    membershipStatus: "Active",
  });
  const [recentProjects, setRecentProjects] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadDashboard = async () => {
      try {
        const data = await getMyDashboardSummary();
        if (!isMounted) return;

        if (data?.membership) {
          setMembership((prev) => ({ ...prev, ...data.membership }));
        }
        setRecentProjects(
          Array.isArray(data?.recentProjects) ? data.recentProjects : []
        );
      } catch (err) {
        console.error("Failed to load candidate dashboard:", err);
      } finally {
        if (isMounted) {
          setDashboardLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  // Temporary dummy data - backend integration later
  const candidate = {
    name: "Candidate Name",
    role: "MERN Stack Developer",
    profileStatus: "Published",
    profileCompletion: 85,
    subscription: membership.planTitle,
  };

  const stats = [
    {
      label: "My Projects",
      value: "04",
      icon: "▧",
      description: "Personal portfolio projects",
    },
    {
      label: "Company Projects",
      value: "02",
      icon: "▣",
      description: "Assigned by HHS",
    },
    {
      label: "Completed Projects",
      value: "01",
      icon: "✓",
      description: "Successfully completed",
    },
    {
      label: "Unread Messages",
      value: "03",
      icon: "✉",
      description: "New conversations",
    },
  ];

  const activities = [
    {
      title: "Profile Published",
      detail: "Your candidate profile is now live.",
      time: "Recently",
    },
    {
      title: "Project Assigned",
      detail: "A new project has been assigned by HHS.",
      time: "Recently",
    },
    {
      title: "Profile Updated",
      detail: "Your profile information was updated.",
      time: "Recently",
    },
  ];

  return (
    <div className="candidate-dashboard-layout">
      <CandidateSidebar />

      <main className="candidate-dashboard-main">
        <CandidateHeader />

        <div className="candidate-dashboard-content">

          {/* Welcome */}
          <section className="candidate-welcome">
            <div>
              <p className="candidate-eyebrow">YOUR CAREER SPACE</p>
              <h2>Welcome back, {candidate.name}!</h2>
              <p>
                Manage your professional profile, projects and career progress
                from one place.
              </p>
            </div>

            <span className="candidate-status-badge">
              ● {candidate.profileStatus}
            </span>
          </section>

          {/* Stats */}
          <section className="candidate-stats-grid">
            {stats.map((stat) => (
              <div className="candidate-stat-card" key={stat.label}>
                <div className="candidate-stat-top">
                  <span>{stat.label}</span>
                  <span className="candidate-stat-icon">{stat.icon}</span>
                </div>

                <h3>{stat.value}</h3>
                <p>{stat.description}</p>
              </div>
            ))}
          </section>

          {/* Main grid */}
          <div className="candidate-dashboard-grid">

            {/* Profile completion */}
            <section className="candidate-panel">
              <div className="candidate-panel-heading">
                <div>
                  <h3>Profile Overview</h3>
                  <p>Your professional profile strength</p>
                </div>
                <span className="candidate-profile-percent">
                  {candidate.profileCompletion}%
                </span>
              </div>

              <div className="candidate-progress-track">
                <div
                  className="candidate-progress-fill"
                  style={{ width: `${candidate.profileCompletion}%` }}
                />
              </div>

              <div className="candidate-profile-info">
                <div>
                  <span>Professional Role</span>
                  <strong>{candidate.role}</strong>
                </div>

                <div>
                  <span>Profile Status</span>
                  <strong className="candidate-green-text">
                    {candidate.profileStatus}
                  </strong>
                </div>

                <div>
                  <span>Subscription Plan</span>
                  <strong>{candidate.subscription}</strong>
                </div>
              </div>

              <button className="candidate-outline-btn">
                View My Resume →
              </button>
            </section>

            {/* Subscription */}
            <section className="candidate-panel candidate-subscription-panel">
              <p className="candidate-eyebrow">YOUR MEMBERSHIP</p>
              <h3>{dashboardLoading ? "Loading..." : membership.planTitle}</h3>
              <p>{membership.planDetail}</p>

              <div className="candidate-subscription-divider" />

              <div className="candidate-subscription-detail">
                <span>Project Access</span>
                <strong>{membership.projectAccess}</strong>
              </div>

              <div className="candidate-subscription-detail">
                <span>Membership Status</span>
                <strong
                  className={
                    membership.membershipStatus === "Active"
                      ? "candidate-green-text"
                      : ""
                  }
                >
                  {membership.membershipStatus}
                </strong>
              </div>

              <button
                type="button"
                className="candidate-primary-btn"
                onClick={() => navigate("/candidate/dashboard/account")}
              >
                View Subscription
              </button>
            </section>

            {/* Recent projects */}
            <section className="candidate-panel candidate-wide-panel">
              <div className="candidate-panel-heading">
                <div>
                  <h3>Recent Projects</h3>
                  <p>Track your latest project activities</p>
                </div>
                <button
                  type="button"
                  className="candidate-text-btn"
                  onClick={() =>
                    navigate("/candidate/dashboard/company-projects")
                  }
                >
                  View All →
                </button>
              </div>

              {dashboardLoading ? (
                <p style={{ color: "#8a8a8a", fontSize: "13px", margin: 0 }}>
                  Loading recent projects...
                </p>
              ) : recentProjects.length === 0 ? (
                <p style={{ color: "#8a8a8a", fontSize: "13px", margin: 0 }}>
                  No projects yet. Add a personal project or view HHS assigned
                  projects.
                </p>
              ) : (
                <div className="candidate-project-list">
                  {recentProjects.map((project) => (
                    <div
                      className="candidate-project-row"
                      key={project.id}
                      onClick={() => project.path && navigate(project.path)}
                      style={{ cursor: project.path ? "pointer" : "default" }}
                    >
                      <div className="candidate-project-symbol">▧</div>

                      <div className="candidate-project-details">
                        <strong>{project.title}</strong>
                        <span>{project.category}</span>

                        <div className="candidate-project-progress">
                          <div
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                      </div>

                      <div className="candidate-project-status">
                        <span>{project.progress}%</span>
                        <small>{project.status}</small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recent activity */}
            <section className="candidate-panel">
              <div className="candidate-panel-heading">
                <div>
                  <h3>Recent Activity</h3>
                  <p>Your latest updates</p>
                </div>
              </div>

              <div className="candidate-activity-list">
                {activities.map((activity) => (
                  <div className="candidate-activity-item" key={activity.title}>
                    <span className="candidate-activity-dot" />

                    <div>
                      <strong>{activity.title}</strong>
                      <p>{activity.detail}</p>
                      <small>{activity.time}</small>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Quick actions */}
            <section className="candidate-panel">
              <div className="candidate-panel-heading">
                <div>
                  <h3>Quick Actions</h3>
                  <p>Access your important sections</p>
                </div>
              </div>

              <div className="candidate-quick-actions">
                <button>＋ Add New Project</button>
                <button>▤ View Resume</button>
                <button>✉ Open Messages</button>
                <button>⚙ Account Settings</button>
              </div>
            </section>

          </div>
        </div>
      </main>
    </div>
  );
}

export default CandidateDashboardPage;
