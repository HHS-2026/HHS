
import { useMemo, useState } from "react";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";

import "./AdminApplicationsPage.css";

const sampleApplications = [
  {
    id: "APL-0003",
    dateApplied: "2026-06-01T08:22:00",
    candidate: "Ali Raza",
    email: "ali.raza@example.com",
    phone: "+92 300 1234567",
    company: "Mosaicel Inc.",
    companyType: "Creative Design Agency",
    companyColor: "#f97316",
    type: "Freelance",
    position: "Intern UI Designer",
    status: "Pending",
  },
  {
    id: "APL-0002",
    dateApplied: "2026-06-01T09:15:00",
    candidate: "Sara Ahmed",
    email: "sara.ahmed@example.com",
    phone: "+92 301 2345678",
    company: "Funk Inc.",
    companyType: "IT Department",
    companyColor: "#777777",
    type: "Part-time",
    position: "Junior UI Designer",
    status: "Under Review",
  },
  {
    id: "APL-0004",
    dateApplied: "2026-06-02T10:30:00",
    candidate: "Hassan Malik",
    email: "hassan.malik@example.com",
    phone: "+92 302 3456789",
    company: "Mosaicel Inc.",
    companyType: "Creative Design Agency",
    companyColor: "#d946ef",
    type: "Freelance",
    position: "Intern UI Designer",
    status: "On-Hold",
  },
  {
    id: "APL-0001",
    dateApplied: "2026-06-03T11:45:00",
    candidate: "Ayesha Khan",
    email: "ayesha.khan@example.com",
    phone: "+92 303 4567890",
    company: "Highspeed Studios",
    companyType: "Creative Design Agency",
    companyColor: "#06b6d4",
    type: "Full-time",
    position: "Senior UX Designer",
    status: "Shortlisted",
  },
  {
    id: "APL-0005",
    dateApplied: "2026-06-04T12:10:00",
    candidate: "Usman Tariq",
    email: "usman.tariq@example.com",
    phone: "+92 304 5678901",
    company: "Funk Inc.",
    companyType: "IT Department",
    companyColor: "#6366f1",
    type: "Part-time",
    position: "Junior UI Designer",
    status: "Rejected",
  },
  {
    id: "APL-0006",
    dateApplied: "2026-06-05T14:20:00",
    candidate: "Mariam Noor",
    email: "mariam.noor@example.com",
    phone: "+92 305 6789012",
    company: "Highspeed Studios",
    companyType: "Creative Design Agency",
    companyColor: "#22c55e",
    type: "Full-time",
    position: "Senior UX Designer",
    status: "Hired",
  },
];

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
  const [applications] = useState(sampleApplications);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [sortOrder, setSortOrder] = useState("Newest");
  const [selectedIds, setSelectedIds] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedApplication, setSelectedApplication] = useState(null);

  const itemsPerPage = 5;

  // Filter and sort applications
  const filteredApplications = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return applications
      .filter((application) => {
        const searchableValues = [
          application.id,
          application.candidate,
          application.email,
          application.phone,
          application.company,
          application.position,
          application.type,
        ];

        const matchesSearch = searchableValues.some((value) =>
          String(value).toLowerCase().includes(searchValue)
        );

        const matchesStatus =
          status === "All" || application.status === status;

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const dateA = new Date(a.dateApplied).getTime();
        const dateB = new Date(b.dateApplied).getTime();

        return sortOrder === "Newest"
          ? dateB - dateA
          : dateA - dateB;
      });
  }, [applications, search, status, sortOrder]);

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredApplications.length / itemsPerPage)
  );

  const startIndex = (currentPage - 1) * itemsPerPage;

  const paginatedApplications = filteredApplications.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // Checkbox selection
  const allVisibleSelected =
    paginatedApplications.length > 0 &&
    paginatedApplications.every((application) =>
      selectedIds.includes(application.id)
    );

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
              Showing {filteredApplications.length} Applications
            </h2>
            <p>Based on your selected filters</p>
          </div>

          <div className="application-overview-count">
            <span>Total Records</span>
            <strong>{applications.length}</strong>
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
            onChange={(e) => setSortOrder(e.target.value)}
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
                {paginatedApplications.length === 0 ? (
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
                          <div
                            className="application-company-logo"
                            style={{
                              backgroundColor: application.companyColor,
                            }}
                          >
                            {application.company.charAt(0)}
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
                            href={`tel:${application.phone}`}
                            title="Call candidate"
                            aria-label="Call candidate"
                          >
                            ☎
                          </a>

                          <a
                            href={`mailto:${application.email}`}
                            title="Email candidate"
                            aria-label="Email candidate"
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
              {filteredApplications.length === 0
                ? 0
                : startIndex + 1}
              {" - "}
              {Math.min(
                startIndex + itemsPerPage,
                filteredApplications.length
              )}{" "}
              of {filteredApplications.length} applications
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
