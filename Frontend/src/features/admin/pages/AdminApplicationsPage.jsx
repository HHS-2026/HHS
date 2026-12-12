
import { useEffect, useState } from "react";
import { getAdminApplications } from "../services/adminService";
import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";

import "./AdminApplicationsPage.css";


const applicationStatuses = [
  "All",
  "Pending",
  "Under Review",
  "On-Hold",
  "Shortlisted",
  "Rejected",
  "Hired",
];

function AdminApplicationsPage() {
const [applications, setApplications] = useState([]);

const [search, setSearch] = useState("");
const [status, setStatus] = useState("All");
const [sortOrder, setSortOrder] = useState("Newest");
const [selectedIds, setSelectedIds] = useState([]);
const [currentPage, setCurrentPage] = useState(1);
const [selectedApplication, setSelectedApplication] = useState(null);

const [loading, setLoading] = useState(true);
const [error, setError] = useState("");

const [pagination, setPagination] = useState({
  total: 0,
  page: 1,
  limit: 5,
  totalPages: 1,
});

const [totalRecords, setTotalRecords] = useState(0);

const itemsPerPage = 5;

  // Filter and sort applications
 // Fetch applications from backend
useEffect(() => {
  let isActive = true;

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getAdminApplications({
        page: currentPage,
        limit: itemsPerPage,
        search: search.trim(),
        status,
        sort: sortOrder,
      });

      if (!isActive) return;

      const responseData = result.data || {};
      const backendApplications = responseData.applications || [];

      const formattedApplications = backendApplications.map((application) => {
        const candidate = application.candidate || {};
        const company = application.company || {};
        const job = application.job || {};

        const fullName = [
          candidate.firstName,
          candidate.lastName,
        ]
          .filter(Boolean)
          .join(" ");

        return {
          id: `APL-${String(application._id || "").slice(-6).toUpperCase()}`,
          mongoId: application._id,
          dateApplied: application.createdAt,
          candidate: fullName || "Unknown Candidate",
          email: candidate.user?.email || "",
          phone: candidate.phone || "Not provided",
          company:
            company.brandName ||
            company.legalName ||
            "Unknown Company",
          companyType: "Company",
          type: job.employmentType || "Not specified",
          position: job.title || "Position unavailable",
          status: application.status || "Pending",
        };
      });

      setApplications(formattedApplications);

      setPagination({
        total: responseData.pagination?.total || 0,
        page: responseData.pagination?.page || currentPage,
        limit: responseData.pagination?.limit || itemsPerPage,
        totalPages: Math.max(
          1,
          responseData.pagination?.totalPages || 1
        ),
      });

      setTotalRecords(
        responseData.stats?.totalApplications || 0
      );

      setSelectedIds([]);
    } catch (err) {
      if (isActive) {
        setError(err.message || "Unable to load applications.");
        setApplications([]);
      }
    } finally {
      if (isActive) {
        setLoading(false);
      }
    }
  };

  // Small delay avoids sending a request on every search keystroke
  const timer = setTimeout(fetchApplications, 300);

  return () => {
    isActive = false;
    clearTimeout(timer);
  };
}, [currentPage, search, status, sortOrder]);

  // Pagination
 const handleFilterChange = (value) => {
  setStatus(value);
  setCurrentPage(1);
  setSelectedIds([]);
};

const handleSearchChange = (value) => {
  setSearch(value);
  setCurrentPage(1);
  setSelectedIds([]);
};

const handleSortChange = (value) => {
  setSortOrder(value);
  setCurrentPage(1);
  setSelectedIds([]);
};
  const filteredApplications = applications;
const paginatedApplications = applications;

const totalPages = pagination.totalPages;

const startIndex =
  pagination.total === 0
    ? 0
    : (currentPage - 1) * itemsPerPage;

  // Checkbox selection
  const allVisibleSelected =
    paginatedApplications.length > 0 &&
    paginatedApplications.every((application) =>
      selectedIds.includes(application.id)
    );


  const toggleApplication = (id) => {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  const toggleAllVisible = () => {
    const visibleIds = paginatedApplications.map(
      (application) => application.id
    );

    if (allVisibleSelected) {
      setSelectedIds((previous) =>
        previous.filter((id) => !visibleIds.includes(id))
      );
    } else {
      setSelectedIds((previous) => [
        ...new Set([...previous, ...visibleIds]),
      ]);
    }
  };

  // Date formatting
  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Status CSS class
  const getStatusClass = (value) => {
    return value.toLowerCase().replaceAll(" ", "-");
  };

  return (
    <div className="admin-dashboard admin-applications-page">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        {/* Page Heading */}
        <section className="admin-applications-heading">
          <div>
            <h1>Applications</h1>
            <span>
              Review and manage candidate applications submitted
              for company job postings.
            </span>
          </div>
        </section>

        {/* Application Overview */}
        <section className="application-overview">
          <div>
           <h2>
  Showing {pagination.total} Applications
</h2>
            <p>Based on your selected filters</p>
          </div>

          <div className="application-overview-count">
            <span>Total Records</span>
<strong>{totalRecords}</strong>
          </div>
        </section>

        {/* Filters and Sorting */}
        <section className="applications-toolbar">
          <div className="application-filter-tabs">
            {applicationStatuses.map((filter) => (
              <button
                key={filter}
                type="button"
                className={`application-filter-btn ${
                  status === filter ? "active" : ""
                }`}
                onClick={() => handleFilterChange(filter)}
              >
                {filter}
              </button>
            ))}
          </div>

          <select
            className="application-sort-select"
            value={sortOrder}
            onChange={(e) => handleSortChange(e.target.value)}
            aria-label="Sort applications"
          >
            <option value="Newest">Newest First</option>
            <option value="Oldest">Oldest First</option>
          </select>
        </section>

        {/* Search */}
        <section className="applications-search">
          <span className="application-search-icon">⌕</span>

          <input
            type="search"
            placeholder="Search application, candidate, company or position..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />

          {search && (
            <button
              type="button"
              onClick={() => handleSearchChange("")}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </section>

        {/* Applications Table */}
        <section className="applications-table-section">
          <div className="applications-table-wrapper">
            <table className="applications-table">
              <thead>
                <tr>
                  <th className="application-checkbox-column">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleAllVisible}
                      aria-label="Select all applications on this page"
                    />
                  </th>

                  <th>ID</th>
                  <th>Date Applied</th>
                  <th>Company</th>
                  <th>Type</th>
                  <th>Position</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
  <tr>
    <td colSpan="9" className="application-empty-state">
      Loading applications...
    </td>
  </tr>
) : error ? (
  <tr>
    <td colSpan="9" className="application-empty-state">
      {error}
    </td>
  </tr>
) : paginatedApplications.length === 0 ? (
                  <tr>
                    <td
                      colSpan="9"
                      className="application-empty-state"
                    >
                      No applications found.
                    </td>
                  </tr>
                ) : (
                  paginatedApplications.map((application) => (
                    <tr key={application.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(application.id)}
                          onChange={() =>
                            toggleApplication(application.id)
                          }
                          aria-label={`Select ${application.id}`}
                        />
                      </td>

                      <td className="application-id">
                        #{application.id}
                      </td>

                      <td className="application-date">
                        {formatDate(application.dateApplied)}
                      </td>

                      <td>
  <div className="application-company">
    <div className="application-company-logo">
      {application.company.charAt(0).toUpperCase()}
    </div>

    <div>
      <strong>{application.company}</strong>
      <span>{application.companyType}</span>
    </div>
  </div>
</td>

                      <td className="application-type">
                        {application.type}
                      </td>

                      <td>{application.position}</td>

                      <td>
                        <div className="application-contact">
  <a
  href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    application.email
  )}&su=${encodeURIComponent(
    `Regarding your application for ${application.position}`
  )}&body=${encodeURIComponent(
    `Hello ${application.candidate},\n\n`
  )}`}
  target="_blank"
  rel="noopener noreferrer"
  title="Email candidate through Gmail"
  aria-label="Email candidate through Gmail"
>
  ✉
</a>
</div>
                      </td>

                      <td>
                        <span
                          className={`application-status status-${getStatusClass(
                            application.status
                          )}`}
                        >
                          {application.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="application-view-btn"
                          onClick={() =>
                            setSelectedApplication(application)
                          }
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="applications-table-footer">
            <p>
  Showing{" "}
  {pagination.total === 0 ? 0 : startIndex + 1}
  {" - "}
  {Math.min(
    startIndex + applications.length,
    pagination.total
  )}{" "}
  of {pagination.total} applications
</p>

            <div className="application-pagination">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() =>
                  setCurrentPage((page) => page - 1)
                }
              >
                « Previous
              </button>

              {Array.from(
                { length: totalPages },
                (_, index) => index + 1
              ).map((page) => (
                <button
                  key={page}
                  type="button"
                  className={
                    currentPage === page ? "active" : ""
                  }
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() =>
                  setCurrentPage((page) => page + 1)
                }
              >
                Next »
              </button>
            </div>
          </div>
        </section>

        {/* Application Details Modal */}
        {selectedApplication && (
          <div
            className="application-modal-overlay"
            onClick={() => setSelectedApplication(null)}
          >
            <section
              className="application-details-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="application-modal-title"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="application-modal-header">
                <div>
                  <p>APPLICATION DETAILS</p>
                  <h2 id="application-modal-title">
                    #{selectedApplication.id}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedApplication(null)}
                  aria-label="Close application details"
                >
                  ×
                </button>
              </div>

              <div className="application-modal-content">
                <div className="application-detail-item">
                  <span>Candidate</span>
                  <strong>{selectedApplication.candidate}</strong>
                </div>

                <div className="application-detail-item">
                  <span>Email</span>
                  <strong>{selectedApplication.email}</strong>
                </div>

                <div className="application-detail-item">
                  <span>Phone</span>
                  <strong>{selectedApplication.phone}</strong>
                </div>

                <div className="application-detail-item">
                  <span>Company</span>
                  <strong>{selectedApplication.company}</strong>
                </div>

                <div className="application-detail-item">
                  <span>Position</span>
                  <strong>{selectedApplication.position}</strong>
                </div>

                <div className="application-detail-item">
                  <span>Employment Type</span>
                  <strong>{selectedApplication.type}</strong>
                </div>

                <div className="application-detail-item">
                  <span>Date Applied</span>
                  <strong>
                    {formatDate(selectedApplication.dateApplied)}
                  </strong>
                </div>

                <div className="application-detail-item">
                  <span>Application Status</span>
                  <strong
                    className={`application-status status-${getStatusClass(
                      selectedApplication.status
                    )}`}
                  >
                    {selectedApplication.status}
                  </strong>
                </div>
              </div>

              <div className="application-modal-footer">
                <button
                  type="button"
                  onClick={() => setSelectedApplication(null)}
                >
                  Close
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminApplicationsPage;
