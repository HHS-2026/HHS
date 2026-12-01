import { useEffect, useMemo, useState } from "react";
import { getAllCandidates } from "../services/adminService";
import { useNavigate } from "react-router-dom";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";

import "./AdminCandidatesPage.css";

function AdminCandidatesPage() {
  const navigate = useNavigate();

  const [candidates, setCandidates] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCandidates = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getAllCandidates();

        setCandidates(response.data || []);
      } catch (err) {
        setError(err.message || "Unable to load candidates.");
      } finally {
        setLoading(false);
      }
    };

    fetchCandidates();
  }, []);

  // Candidate Statistics
  const totalCandidates = candidates.length;

  const completeProfiles = candidates.filter(
    (candidate) => candidate.profileCompleteness === "complete",
  ).length;

  const incompleteProfiles = candidates.filter(
    (candidate) => candidate.profileCompleteness === "incomplete",
  ).length;

  // Search and Filter
  const filteredCandidates = useMemo(() => {
    return candidates.filter((candidate) => {
      const searchValue = search.toLowerCase().trim();

      const matchesSearch =
        candidate.fullName.toLowerCase().includes(searchValue) ||
        candidate.email.toLowerCase().includes(searchValue) ||
        candidate.targetRole.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "all" ||
        candidate.profileCompleteness === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [candidates, search, statusFilter]);

  const formatDate = (date) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const handleViewProfile = (candidateId) => {
    // Profile details page baad mein connect karenge.
    navigate(`/admin/candidates/${candidateId}`);
  };

  return (
    <div className="admin-layout">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        <div className="admin-dashboard admin-candidates-page">
          {/* Page Heading */}
          <div className="admin-page-heading">
            <div>
              <p>CANDIDATE MANAGEMENT</p>
              <h1>Candidates</h1>
              <span>View and manage registered candidate profiles.</span>
            </div>
          </div>

          {/* Statistics */}
          <div className="admin-stats-grid">
            <div className="admin-stat-card">
              <p>Total Candidates</p>
              <h2>{totalCandidates}</h2>
              <span>Registered candidates</span>
            </div>

            <div className="admin-stat-card">
              <p>Complete Profiles</p>
              <h2>{completeProfiles}</h2>
              <span>Profiles with complete information</span>
            </div>

            <div className="admin-stat-card">
              <p>Incomplete Profiles</p>
              <h2>{incompleteProfiles}</h2>
              <span>Profiles requiring more information</span>
            </div>
          </div>

          {/* Candidate Records */}
          <section className="admin-candidate-section">
            <div className="admin-section-heading">
              <h2>Registered Candidates</h2>
            </div>

            {/* Search and Filter */}
            <div className="admin-candidate-toolbar">
              <input
                type="text"
                placeholder="Search by name, email or target role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Candidates</option>
                <option value="complete">Complete Profile</option>
                <option value="incomplete">Incomplete Profile</option>
              </select>
            </div>

            {/* Candidates Table */}
            <div className="admin-candidate-table-wrapper">
              <table className="admin-candidate-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Target Role</th>
                    <th>Location</th>
                    <th>Joined Date</th>
                    <th>Profile Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

               
<tbody>
  {loading ? (
    <tr>
      <td colSpan="6" className="admin-empty-state">
        Loading candidates...
      </td>
    </tr>
  ) : error ? (
    <tr>
      <td colSpan="6" className="admin-empty-state">
        {error}
      </td>
    </tr>
  ) : filteredCandidates.length > 0 ? (
    filteredCandidates.map((candidate) => (
      <tr key={candidate._id}>
        <td>
          <div className="admin-candidate-identity">
            <strong>{candidate.fullName}</strong>
            <span>{candidate.email}</span>
          </div>
        </td>

        <td>{candidate.targetRole || "Not specified"}</td>

        <td>
          {[
            candidate.location?.city,
            candidate.location?.country,
          ]
            .filter(Boolean)
            .join(", ") || "Not specified"}
        </td>

        <td>
          {candidate.createdAt
            ? new Date(candidate.createdAt).toLocaleDateString(
                "en-GB",
                {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                }
              )
            : "—"}
        </td>

        <td>
          <span
            className={`admin-candidate-status status-${candidate.profileCompleteness}`}
          >
            {candidate.profileCompleteness === "complete"
              ? "Complete"
              : "Incomplete"}
          </span>
        </td>

        <td>
          <button
            type="button"
            className="admin-candidate-view-btn"
            onClick={() => handleViewProfile(candidate._id)}
          >
            View Profile
          </button>
        </td>
      </tr>
    ))
  ) : (
    <tr>
      <td colSpan="6" className="admin-empty-state">
        No candidates found.
      </td>
    </tr>
  )}
</tbody>

              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default AdminCandidatesPage;
