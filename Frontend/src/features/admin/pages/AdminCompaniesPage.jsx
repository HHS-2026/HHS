
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import "./AdminCompaniesPage.css";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";

import { getAllCompanies } from "../services/adminService";

function AdminCompaniesPage() {
  const [companies, setCompanies] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  // Fetch companies from backend
  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getAllCompanies();

        setCompanies(
          Array.isArray(response.data) ? response.data : []
        );
      } catch (err) {
        setError(err.message || "Unable to load companies.");
      } finally {
        setLoading(false);
      }
    };

    fetchCompanies();
  }, []);

  // Normalize company status
const getStatus = (company) =>
  (company.verificationStatus || "not_submitted").toLowerCase();

  // Company statistics
  const stats = useMemo(() => {
    return {
      total: companies.length,
      pending: companies.filter(
        (company) =>
          ["pending", "under_review"].includes(getStatus(company))
      ).length,
      approved: companies.filter(
        (company) => getStatus(company) === "approved"
      ).length,
      rejected: companies.filter(
        (company) => getStatus(company) === "rejected"
      ).length,
    };
  }, [companies]);

  // Search and status filtering
  const filteredCompanies = useMemo(() => {
    return companies.filter((company) => {
      const companyName =
        company.legalName || company.brandName || "";

      const companyEmail =
        company.companyEmail || company.user?.email || "";

      const matchesSearch =
        companyName.toLowerCase().includes(search.toLowerCase()) ||
        companyEmail.toLowerCase().includes(search.toLowerCase());

      const companyStatus = getStatus(company);

      const matchesStatus =
        status === "All" ||
        (status === "Pending" &&
          ["pending", "under_review"].includes(companyStatus)) ||
        companyStatus === status.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [companies, search, status]);

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleDateString();
  };

  const formatStatus = (value) => {
    return value
      .replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  return (
    <div className="admin-dashboard admin-companies-page">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        <section className="admin-page-heading">
          <div>
            <p>ADMIN MANAGEMENT</p>
            <h1>Company Verification</h1>
            <span>
              Review and manage company verification requests.
            </span>
          </div>
        </section>

        {/* Company Statistics */}
        <section className="admin-stats-grid">
          {[
            ["Total Companies", stats.total],
            ["Pending", stats.pending],
            ["Approved", stats.approved],
            ["Rejected", stats.rejected],
          ].map(([title, value]) => (
            <div className="admin-stat-card" key={title}>
              <p>{title}</p>
              <h3>{loading ? "..." : value}</h3>
              <span>Company records</span>
            </div>
          ))}
        </section>

        {/* Company Requests */}
        <section className="admin-company-section">
          <div className="admin-section-heading">
            <h2>Company Requests</h2>
            <span>Verification records</span>
          </div>

          <div className="admin-company-toolbar">
            <input
              type="search"
              placeholder="Search company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {error && (
            <p className="admin-error-message">{error}</p>
          )}

          <div className="admin-company-table-wrapper">
            <table className="admin-company-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Email</th>
                  <th>Registration Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="admin-empty-state">
                      Loading companies...
                    </td>
                  </tr>
                ) : filteredCompanies.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="admin-empty-state">
                      {error
                        ? "Unable to load company records."
                        : "No company records found."}
                    </td>
                  </tr>
                ) : (
                  filteredCompanies.map((company) => (
                    <tr key={company._id}>
                      <td>
                        {company.legalName ||
                          company.brandName ||
                          "Unnamed Company"}
                      </td>

                      <td>
                        {company.companyEmail ||
                          company.user?.email ||
                          "—"}
                      </td>

                      <td>
                        {formatDate(
                          company.submittedAt || company.createdAt
                        )}
                      </td>

                      <td>
                        {formatStatus(getStatus(company))}
                      </td>

                      <td>
                        <button
                          type="button"
                          className="admin-company-review-btn"
                          onClick={() =>
                            navigate(`/admin/companies/${company._id}`)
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

export default AdminCompaniesPage;
