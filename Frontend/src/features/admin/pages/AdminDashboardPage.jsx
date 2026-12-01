
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import "./AdminDashboardPage.css";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import StatsCard from "../components/StatsCard";

import { getDashboardStats } from "../services/adminService";

function AdminDashboardPage() {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalCompanies: "—",
    pendingCompanies: "—",
    totalRecruiters: "—",
    totalCandidates: "—",
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getDashboardStats();

        const data = response.data;

        setStats({
          totalCompanies: data?.totalCompanies ?? "—",
          pendingCompanies: data?.pendingCompanies ?? "—",
          totalRecruiters: data?.totalRecruiters ?? "—",
          totalCandidates: data?.totalCandidates ?? "—",
        });
      } catch (err) {
        setError(err.message || "Unable to load dashboard statistics.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardStats();
  }, []);

  const statCards = [
    {
      title: "Total Companies",
      value: stats.totalCompanies,
      description: "Registered companies",
    },
    {
      title: "Pending Companies",
      value: stats.pendingCompanies,
      description: "Awaiting verification",
    },
    {
      title: "Total Recruiters",
      value: stats.totalRecruiters,
      description: "Registered recruiters",
    },
    {
      title: "Total Candidates",
      value: stats.totalCandidates,
      description: "Registered candidates",
    },
  ];

  return (
    <div className="admin-dashboard">

      {/* Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <main className="admin-main">

        {/* Header */}
        <AdminHeader />

        {/* Welcome Section */}
        <section className="admin-welcome">
          <div>
            <h2>Welcome to HHS Admin Panel</h2>

            <p>
              Manage companies, recruiters, candidates and platform
              activities from one place.
            </p>
          </div>
        </section>

        {/* Statistics */}
        <section className="admin-stats-section">

          <div className="admin-section-heading">
            <h2>Platform Overview</h2>
            <span>Live platform statistics</span>
          </div>

          {error && (
            <p className="admin-error-message">
              {error}
            </p>
          )}

          <div className="admin-stats-grid">
            {statCards.map((stat) => (
              <StatsCard
                key={stat.title}
                title={stat.title}
                value={loading ? "..." : stat.value}
                description={stat.description}
              />
            ))}
          </div>

        </section>

        {/* Verification Management */}
        <section className="admin-verification-section">

          <div className="admin-section-heading">
            <h2>Verification Management</h2>
            <span>Review submitted applications</span>
          </div>

          <div className="admin-verification-grid">

            {/* Company Verification */}
            <button
              type="button"
              className="admin-management-card"
              onClick={() => navigate("/admin/companies")}
            >
              <div>
                <h3>Company Verification</h3>

                <p>
                  Review company registration details and documents.
                </p>
              </div>

              <span className="admin-card-arrow">→</span>
            </button>

            {/* Recruiter Verification */}
            <button
              type="button"
              className="admin-management-card"
              onClick={() => navigate("/admin/recruiters")}
            >
              <div>
                <h3>Recruiter Verification</h3>

                <p>
                  Review recruiter identity and company affiliation.
                </p>
              </div>

              <span className="admin-card-arrow">→</span>
            </button>


{/* Candidate Management */}
<button
  type="button"
  className="admin-management-card"
  onClick={() => navigate("/admin/candidates")}
>
  <div>
    <h3>Candidate Management</h3>
    <p>
      View registered candidates and their profile information.
    </p>
  </div>
  <span className="admin-card-arrow">→</span>
</button>

{/* Job Management */}
<button
  type="button"
  className="admin-management-card"
  onClick={() => navigate("/admin/jobs")}
>
  <div>
    <h3>Job Management</h3>
    <p>
      View and manage jobs posted by registered companies.
    </p>
  </div>
  <span className="admin-card-arrow">→</span>
</button>


          </div>

        </section>

      </main>
    </div>
  );
}

// {/* Candidate Management */}
// <button
//   type="button"
//   className="admin-management-card"
//   onClick={() => navigate("/admin/candidates")}
// >
//   <div>
//     <h3>Candidate Management</h3>

//     <p>
//       View registered candidates and their profile information.
//     </p>
//   </div>

//   <span className="admin-card-arrow">→</span>
// </button>

export default AdminDashboardPage;
