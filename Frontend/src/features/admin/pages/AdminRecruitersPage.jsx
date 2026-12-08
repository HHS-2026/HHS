
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import { getAllRecruiters } from "../services/adminService";

import "./AdminRecruitersPage.css";

function AdminRecruitersPage() {
  const navigate = useNavigate();

  const [recruiters, setRecruiters] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch actual recruiter records from backend
  useEffect(() => {
    let isMounted = true;

    const fetchRecruiters = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getAllRecruiters();

        if (isMounted) {
          setRecruiters(
            Array.isArray(response.data) ? response.data : []
          );
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.message || "Unable to load recruiter records."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchRecruiters();

    return () => {
      isMounted = false;
    };
  }, []);

  const getStatus = (recruiter) =>
    (recruiter.verificationStatus || "not_submitted").toLowerCase();

  const stats = useMemo(() => ({
    total: recruiters.length,
    pending: recruiters.filter(
      (r) => getStatus(r) === "pending"
    ).length,
    underReview: recruiters.filter(
      (r) => getStatus(r) === "under_review"
    ).length,
    approved: recruiters.filter(
      (r) => getStatus(r) === "approved"
    ).length,
    rejected: recruiters.filter(
      (r) => getStatus(r) === "rejected"
    ).length,
  }), [recruiters]);

  const filteredRecruiters = useMemo(() => {
    return recruiters.filter((recruiter) => {
      const name = recruiter.fullName || "";
      const email = recruiter.email || "";
      const company = recruiter.company?.legalName || "";
      const jobTitle = recruiter.jobTitle || "";

      const searchValue = search.toLowerCase();

      const matchesSearch =
        name.toLowerCase().includes(searchValue) ||
        email.toLowerCase().includes(searchValue) ||
        company.toLowerCase().includes(searchValue) ||
        jobTitle.toLowerCase().includes(searchValue);

      const recruiterStatus = getStatus(recruiter);

      const matchesStatus =
        status === "All" ||
        recruiterStatus === status.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [recruiters, search, status]);

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleDateString();
  };

  const formatStatus = (value) =>
    value
      .replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());

  return (
    <div className="admin-dashboard admin-recruiters-page">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        {/* Page Heading */}
        <section className="admin-page-heading">
          <div>
            <p>ADMIN MANAGEMENT</p>
            <h1>Recruiter Verification</h1>
            <span>
              Review and manage recruiter verification applications.
            </span>
          </div>
        </section>

        {/* Statistics */}
        <section className="admin-stats-grid">
          {[
            ["Total Recruiters", stats.total],
            ["Pending", stats.pending],
            ["Under Review", stats.underReview],
            ["Approved", stats.approved],
            ["Rejected", stats.rejected],
          ].map(([title, value]) => (
            <div className="admin-stat-card" key={title}>
              <p>{title}</p>
              <h3>{value}</h3>
              <span>Recruiter records</span>
            </div>
          ))}
        </section>

        {/* Recruiter Requests */}
        <section className="admin-recruiter-section">
          <div className="admin-section-heading">
            <h2>Recruiter Applications</h2>
            <span>Verification records</span>
          </div>

          {/* Search and Filter */}
          <div className="admin-recruiter-toolbar">
            <input
              type="search"
              placeholder="Search recruiter or company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="All">All Status</option>
              <option value="pending">Pending</option>
              <option value="under_review">Under Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {/* Recruiter Table */}
          <div className="admin-recruiter-table-wrapper">
            <table className="admin-recruiter-table">
              <thead>
                <tr>
                  <th>Recruiter</th>
                  <th>Job Title</th>
                  <th>Company</th>
                  <th>Submission Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="admin-empty-state">
                      Loading recruiter records...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan="6" className="admin-empty-state">
                      {error}
                    </td>
                  </tr>
                ) : filteredRecruiters.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="admin-empty-state">
                      No recruiter records found.
                    </td>
                  </tr>
                ) : (
                  filteredRecruiters.map((recruiter) => (
                    <tr key={recruiter._id}>
                      <td>
                        <div className="admin-recruiter-identity">
                          <strong>
                            {recruiter.fullName || "Unnamed Recruiter"}
                          </strong>
                          <span>{recruiter.email || "—"}</span>
                        </div>
                      </td>

                      <td>{recruiter.jobTitle || "—"}</td>

                      <td>
                        {recruiter.company?.legalName || "—"}
                      </td>

                      <td>
                        {formatDate(
                          recruiter.submittedAt || recruiter.createdAt
                        )}
                      </td>

                      <td>
                        <span
                          className={`admin-recruiter-status status-${getStatus(
                            recruiter
                          )}`}
                        >
                          {formatStatus(getStatus(recruiter))}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="admin-recruiter-review-btn"
                          onClick={() =>
                            navigate(`/admin/recruiters/${recruiter._id}`)
                          }
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminRecruitersPage;
