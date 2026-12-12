import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import CandidateSidebar from "../components/CandidateSidebar";
import CandidateHeader from "../components/CandidateHeader";
import { getMyDashboardSummary } from "../services/candidateService";
import "../components/CandidateDashboard.css";
import { ROUTES } from "../../../routes";
import { getMyCandidateProfile } from "../services/candidateService";
import { getMyApplications } from "../services/candidateApplicationService";
import { getMyProjects } from "../services/candidateProjectService";

const calculateProfileCompletion = (candidate) => {
  if (!candidate) return 0;

  // Step 1: Role
  const step1 = Boolean(
    candidate.targetRole ||
    candidate.customRole ||
    candidate.roleName
  );

  // Step 2: Personal Information
  const locationCountry =
    candidate.location?.country || candidate.country;

  const locationCity =
    candidate.location?.city || candidate.city;

  const step2Fields = [
    candidate.firstName,
    candidate.lastName,
    candidate.contactEmail || candidate.accountEmail || candidate.email,
    candidate.phone,
    locationCountry,
    locationCity,
    candidate.headline,
    candidate.bio,
    candidate.availability,
    candidate.workPreference || candidate.workPref,
  ];

  const step2 = step2Fields.every(
    (field) => Boolean(String(field || "").trim())
  );

  // Step 3: Skills
  const step3 = Array.isArray(candidate.skills) &&
    candidate.skills.some((skill) =>
      Boolean(
        (typeof skill === "string" ? skill : skill?.name || "").trim()
      )
    );

  // Step 4: Resume
  const resumeUploaded = Boolean(
    candidate.resume?.fileName ||
    candidate.resume?.originalName ||
    candidate.resumeFile ||
    candidate.resumeUploaded
  );

  const resumeBuilderFields = [
    candidate.rSummary,
    candidate.rSkills,
    candidate.rExp,
    candidate.rEdu,
    candidate.rProjects,
    candidate.rCerts,
  ];

  const resumeBuilt = resumeBuilderFields.some(
    (field) => Boolean(String(field || "").trim())
  );

  const step4 = resumeUploaded || resumeBuilt;

  // Step 5: Saved profile
  const step5 = Boolean(candidate._id);

  const completedSteps = [
    step1,
    step2,
    step3,
    step4,
    step5,
  ].filter(Boolean).length;

  return completedSteps * 20;
};

function CandidateDashboardPage() {
  const navigate = useNavigate();

  const [candidate, setCandidate] = useState(null);
  const [applicationsCount, setApplicationsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [projectsCount, setProjectsCount] = useState(0);
  const [completedProjectsCount, setCompletedProjectsCount] = useState(0);
  const [companyProjectsCount, setCompanyProjectsCount] = useState(0);
  const [activities, setActivities] = useState([]);

  const [membership, setMembership] = useState({
    planTitle: "Free Plan",
    planDetail: "Your current HHS membership and project access.",
    projectAccess: "Free Projects",
    membershipStatus: "Active",
  });

  const [recentProjects, setRecentProjects] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);

  // Candidate profile, applications and personal projects
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const [
          profileResponse,
          applicationsResponse,
          projectsResponse,
        ] = await Promise.all([
          getMyCandidateProfile(),
          getMyApplications(),
          getMyProjects(),
        ]);

        const profile =
          profileResponse?.candidate ||
          profileResponse?.data?.candidate ||
          profileResponse?.data ||
          profileResponse;

        const applications =
          applicationsResponse?.data?.applications ||
          applicationsResponse?.applications ||
          applicationsResponse?.data ||
          applicationsResponse;

        const projects =
          projectsResponse?.data?.projects ||
          projectsResponse?.projects ||
          projectsResponse?.candidateProjects ||
          projectsResponse?.data ||
          projectsResponse;

        const applicationList = Array.isArray(applications)
          ? applications
          : [];

        const projectList = Array.isArray(projects)
          ? projects
          : [];

        setCandidate(profile);
        setApplicationsCount(applicationList.length);
        setProjectsCount(projectList.length);

        const assignedProjects = Array.isArray(profile?.assignedProjects)
          ? profile.assignedProjects
          : [];

        const assignedProjectIds = new Set(
          [
            profile?.assignedProject,
            ...assignedProjects.map((item) => item?.project || item),
          ]
            .filter(Boolean)
            .map((project) => String(project?._id || project))
        );

        setCompanyProjectsCount(assignedProjectIds.size);

        setCompletedProjectsCount(
          projectList.filter(
            (project) =>
              project.status?.toLowerCase() === "completed"
          ).length
        );

        const recentApplicationActivities = applicationList
          .slice(0, 5)
          .map((application) => ({
            id: application._id,
            title: `Applied for ${application.job?.title || "Job"}`,
            detail: `Company: ${
              application.company?.brandName ||
              application.company?.legalName ||
              "Not available"
            }`,
            time: application.createdAt
              ? new Date(application.createdAt).toLocaleDateString()
              : "Recently",
          }));

        setActivities(recentApplicationActivities);

       

      } catch (err) {
        console.error("Candidate dashboard error:", err);
        setError(err.message || "Unable to load dashboard.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Membership and recent dashboard projects
  useEffect(() => {
    let isMounted = true;

    const loadDashboard = async () => {
      try {
        const response = await getMyDashboardSummary();

        if (!isMounted) return;

        const data = response?.data || response;

        if (data?.membership) {
          setMembership((prev) => ({
            ...prev,
            ...data.membership,
          }));
        }

        setRecentProjects(
          Array.isArray(data?.recentProjects)
            ? data.recentProjects
            : []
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

const candidateName = candidate
  ? `${candidate.firstName || ""} ${candidate.lastName || ""}`.trim()
  : "";

const candidateRole =
  candidate?.headline ||
  candidate?.customRole ||
  candidate?.targetRole ||
  "Role not added";

const profileStatus = candidate?.profileStatus || "Draft";
const profileCompletion = calculateProfileCompletion(candidate);
  const stats = [
    {
  label: "My Projects",
  value: String(projectsCount).padStart(2, "0"),
  icon: "▧",
  description: "Personal portfolio projects",
},
   {
  label: "Company Projects",
  value: String(companyProjectsCount).padStart(2, "0"),
  icon: "▣",
  description: "Assigned by HHS",
},
   {
  label: "Completed Projects",
  value: String(completedProjectsCount).padStart(2, "0"),
  icon: "✓",
  description: "Successfully completed",
},
    {
      label: "Unread Messages",
      value: "03",
      icon: "✉",
      description: "New conversations",
    },
    {
  label: "My Applications",
  value: String(applicationsCount).padStart(2, "0"),
  icon: "▣",
  description: "Jobs you have applied for",
},
  ];


  if (loading) {
    return (
      <div className="candidate-dashboard-layout">
        <CandidateSidebar />
        <main className="candidate-dashboard-main">
          <CandidateHeader />
          <div className="candidate-dashboard-content">
            <p>Loading your dashboard...</p>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="candidate-dashboard-layout">
        <CandidateSidebar />
        <main className="candidate-dashboard-main">
          <CandidateHeader />
          <div className="candidate-dashboard-content">
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>
              Try Again
            </button>
          </div>
        </main>
      </div>
    );
  }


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
<h2>Welcome back, {candidateName || "Candidate"}!</h2>              <p>
                Manage your professional profile, projects and career progress
                from one place.
              </p>
            </div>

            <span className="candidate-status-badge">
  ● {profileStatus}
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
  {profileCompletion}%
</span>
              </div>

              <div className="candidate-progress-track">
               <div
  className="candidate-progress-fill"
  style={{ width: `${profileCompletion}%` }}
/>
              </div>

              <div className="candidate-profile-info">
                <div>
                  <span>Professional Role</span>
                  <strong>{candidateRole}</strong>
                </div>

                <div>
                  <span>Profile Status</span>
                  <strong className="candidate-green-text">
  {profileStatus}
</strong>
                </div>

                <div>
                  <span>Subscription Plan</span>
                  <strong>{membership.planTitle}</strong>
                </div>
              </div>
{/* 
              <button className="candidate-outline-btn">
                View My Resume →
              </button> */}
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
  {activities.length > 0 ? (
    activities.map((activity) => (
      <div className="candidate-activity-item" key={activity.id}>
        <span className="candidate-activity-dot" />

        <div>
          <strong>{activity.title}</strong>
          <p>{activity.detail}</p>
          <small>{activity.time}</small>
        </div>
      </div>
    ))
  ) : (
    <div className="candidate-empty-state">
      <p>No recent activity yet.</p>
    </div>
  )}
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
  <button onClick={() => navigate(ROUTES.candidateJobs)}>
    🔍 Browse Jobs
  </button>

  <button onClick={() => navigate(ROUTES.candidateProjects)}>
    ＋ Add New Project
  </button>

  <button onClick={() => navigate(ROUTES.candidateResume)}>
    ▤ View Resume
  </button>

  <button onClick={() => navigate(ROUTES.candidateMessages)}>
    ✉ Open Messages
  </button>

  <button onClick={() => navigate(ROUTES.candidateAccount)}>
    ⚙ Account Settings
  </button>
</div>
            </section>

          </div>
        </div>
      </main>
    </div>
  );
}

export default CandidateDashboardPage;