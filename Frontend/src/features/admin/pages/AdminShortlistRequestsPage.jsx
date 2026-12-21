
import { useEffect, useState } from "react";

import {
  getAdminShortlistRequests,
  approveAdminShortlistRequest,
  rejectAdminShortlistRequest,
} from "../services/adminService";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";

import "./AdminShortlistRequestsPage.css";

const requestStatuses = [
  "All",
  "Pending",
  "Processing",
  "Approved",
  "Rejected",
];

function AdminShortlistRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState("Pending");
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [actionRequest, setActionRequest] = useState(null);
  const [actionType, setActionType] = useState("");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  const itemsPerPage = 10;

  // Fetch shortlist requests
  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page: currentPage,
        limit: itemsPerPage,
      };

      if (status !== "All") {
        params.status = status;
      }

      const result = await getAdminShortlistRequests(params);

      const responseData = result.data || {};
      const backendRequests = Array.isArray(responseData)
        ? responseData
        : responseData.requests ||
          responseData.shortlistRequests ||
          [];

      setRequests(backendRequests);

      setPagination({
        total: result.pagination?.total || 0,
        page: result.pagination?.page || currentPage,
        limit: result.pagination?.limit || itemsPerPage,
        totalPages: Math.max(
          1,
          result.pagination?.totalPages || 1
        ),
      });
    } catch (err) {
      setError(err.message || "Unable to load shortlist requests.");
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [currentPage, status]);

  // Format date
  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Get company name
  const getCompanyName = (company) => {
    return (
      company?.brandName ||
      company?.legalName ||
      "Unknown Company"
    );
  };

  // Get candidate name
  const getCandidateName = (candidate) => {
    return [
      candidate?.firstName,
      candidate?.lastName,
    ]
      .filter(Boolean)
      .join(" ") || "Unknown Candidate";
  };

  // Status class
  const getStatusClass = (value) => {
    return (value || "").toLowerCase().replaceAll(" ", "-");
  };

  // Open action confirmation
  const openActionModal = (request, type) => {
    setActionRequest(request);
    setActionType(type);
    setMessage("");
  };

  // Approve or reject request
  const handleRequestAction = async () => {
    if (!actionRequest || actionLoading) return;

    try {
      setActionLoading(true);
      setError("");

      if (actionType === "approve") {
        await approveAdminShortlistRequest(
          actionRequest._id,
          message.trim()
        );
      } else {
        await rejectAdminShortlistRequest(
          actionRequest._id,
          message.trim()
        );
      }

      setActionRequest(null);
      setActionType("");
      setMessage("");
      setSelectedRequest(null);

      await fetchRequests();
    } catch (err) {
      setError(err.message || "Unable to process request.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusChange = (value) => {
    setStatus(value);
    setCurrentPage(1);
  };

  return (
    <div className="admin-dashboard admin-shortlist-page">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        {/* Page Heading */}
       <section className="admin-shortlist-heading">
  <div>
    <h1>Shortlist Requests</h1>
    <span>
      Review company requests to shortlist candidates.
    </span>
  </div>

  <button
    type="button"
    className="admin-shortlist-refresh-btn"
    onClick={() => fetchRequests()}
    disabled={loading}
  >
    {loading ? "Refreshing..." : "↻ Refresh"}
  </button>
</section>

        {/* Overview */}
        <section className="shortlist-overview">
          <div>
            <h2>
              Showing {pagination.total} Requests
            </h2>
            <p>Based on your selected status</p>
          </div>

          <div className="shortlist-overview-count">
            <span>Total Requests</span>
            <strong>{pagination.total}</strong>
          </div>
        </section>

        {/* Status Filters */}
        <section className="shortlist-toolbar">
          <div className="shortlist-filter-tabs">
            {requestStatuses.map((filter) => (
              <button
                key={filter}
                type="button"
                className={`shortlist-filter-btn ${
                  status === filter ? "active" : ""
                }`}
                onClick={() => handleStatusChange(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </section>

        {/* Requests Table */}
        <section className="shortlist-table-section">
          <div className="shortlist-table-wrapper">
            <table className="shortlist-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Request Date</th>
                  <th>Company</th>
                  <th>Candidate</th>
                  <th>Job Position</th>
                  <th>Application Status</th>
                  <th>Request Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" className="shortlist-empty-state">
                      Loading shortlist requests...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan="8" className="shortlist-empty-state">
                      {error}
                    </td>
                  </tr>
                ) : requests.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="shortlist-empty-state">
                      No shortlist requests found.
                    </td>
                  </tr>
                ) : (
                  requests.map((request) => {
                    const company = request.company || {};
                    const candidate = request.candidate || {};
                    const application = request.application || {};
                    const job = application.job || {};

                    return (
                      <tr key={request._id}>
                        <td className="shortlist-request-id">
                          #{String(request._id).slice(-6).toUpperCase()}
                        </td>

                        <td className="shortlist-date">
                          {formatDate(request.createdAt)}
                        </td>

                        <td>
                          <div className="shortlist-company">
                            <div className="shortlist-company-logo">
                              {getCompanyName(company).charAt(0).toUpperCase()}
                            </div>
                            <strong>{getCompanyName(company)}</strong>
                          </div>
                        </td>

                        <td>
                          {getCandidateName(candidate)}
                        </td>

                        <td>
                          {job.title || "Position unavailable"}
                        </td>

                        <td>
                          <span
                            className={`shortlist-status status-${getStatusClass(
                              application.status
                            )}`}
                          >
                            {application.status || "Unknown"}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`shortlist-status status-${getStatusClass(
                              request.status
                            )}`}
                          >
                            {request.status}
                          </span>
                        </td>

                        <td>
                          <div className="shortlist-actions">
                            <button
                              type="button"
                              className="shortlist-view-btn"
                              onClick={() => setSelectedRequest(request)}
                            >
                              View
                            </button>

                            {request.status === "Pending" && (
                              <>
                                <button
                                  type="button"
                                  className="shortlist-approve-btn"
                                  onClick={() =>
                                    openActionModal(request, "approve")
                                  }
                                >
                                  Approve
                                </button>

                                <button
                                  type="button"
                                  className="shortlist-reject-btn"
                                  onClick={() =>
                                    openActionModal(request, "reject")
                                  }
                                >
                                  Reject
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="shortlist-table-footer">
            <p>
              Showing {pagination.total === 0
                ? 0
                : (currentPage - 1) * itemsPerPage + 1}
              {" - "}
              {Math.min(
                currentPage * itemsPerPage,
                pagination.total
              )}
              {" of "}
              {pagination.total} requests
            </p>

            <div className="shortlist-pagination">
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
                { length: pagination.totalPages },
                (_, index) => index + 1
              ).map((page) => (
                <button
                  key={page}
                  type="button"
                  className={currentPage === page ? "active" : ""}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                disabled={currentPage === pagination.totalPages}
                onClick={() =>
                  setCurrentPage((page) => page + 1)
                }
              >
                Next »
              </button>
            </div>
          </div>
        </section>

        {/* Request Details Modal */}
        {selectedRequest && (
          <div
            className="shortlist-modal-overlay"
            onClick={() => setSelectedRequest(null)}
          >
            <section
              className="shortlist-details-modal"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shortlist-modal-header">
                <div>
                  <p>SHORTLIST REQUEST DETAILS</p>
                  <h2>
                    #{String(selectedRequest._id).slice(-6).toUpperCase()}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedRequest(null)}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              <div className="shortlist-modal-content">
                <div>
                  <span>Company</span>
                  <strong>
                    {getCompanyName(selectedRequest.company)}
                  </strong>
                </div>

                <div>
                  <span>Candidate</span>
                  <strong>
                    {getCandidateName(selectedRequest.candidate)}
                  </strong>
                </div>

                <div>
                  <span>Job Position</span>
                  <strong>
                    {selectedRequest.application?.job?.title || "Not available"}
                  </strong>
                </div>

                <div>
                  <span>Application Status</span>
                  <strong>
                    {selectedRequest.application?.status || "Unknown"}
                  </strong>
                </div>

                <div>
                  <span>Requested By</span>
                  <strong>
                    {selectedRequest.requestedBy?.email || "Not available"}
                  </strong>
                </div>

                <div>
                  <span>Request Date</span>
                  <strong>
                    {formatDate(selectedRequest.createdAt)}
                  </strong>
                </div>

                <div>
                  <span>Request Status</span>
                  <strong>{selectedRequest.status}</strong>
                </div>

                {selectedRequest.adminResponse?.message && (
                  <div className="shortlist-modal-message">
                    <span>Admin Response</span>
                    <strong>
                      {selectedRequest.adminResponse.message}
                    </strong>
                  </div>
                )}
              </div>

              <div className="shortlist-modal-footer">
                <button
                  type="button"
                  onClick={() => setSelectedRequest(null)}
                >
                  Close
                </button>
              </div>
            </section>
          </div>
        )}

        {/* Approve / Reject Confirmation Modal */}
        {actionRequest && (
          <div
            className="shortlist-modal-overlay"
            onClick={() => {
              if (!actionLoading) {
                setActionRequest(null);
                setActionType("");
              }
            }}
          >
            <section
              className="shortlist-action-modal"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shortlist-modal-header">
                <div>
                  <p>
                    {actionType === "approve" ? "APPROVE REQUEST" : "REJECT REQUEST"}
                  </p>
                  <h2>
                    {actionType === "approve"
                      ? "Confirm Approval"
                      : "Confirm Rejection"}
                  </h2>
                </div>

                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => {
                    setActionRequest(null);
                    setActionType("");
                  }}
                >
                  ×
                </button>
              </div>

              <div className="shortlist-action-content">
                <p>
                  {actionType === "approve"
                    ? "Approving this request will shortlist the candidate and consume one company shortlist quota."
                    : "Are you sure you want to reject this company's shortlist request? No quota will be consumed."}
                </p>

                <label htmlFor="shortlist-admin-message">
                  Admin response (optional)
                </label>

                <textarea
                  id="shortlist-admin-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write a response..."
                  maxLength={2000}
                  rows={4}
                />

                <small>{message.length}/2000 characters</small>
              </div>

              <div className="shortlist-action-footer">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => {
                    setActionRequest(null);
                    setActionType("");
                  }}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={actionLoading}
                  className={
                    actionType === "approve"
                      ? "shortlist-confirm-approve"
                      : "shortlist-confirm-reject"
                  }
                  onClick={handleRequestAction}
                >
                  {actionLoading
                    ? "Processing..."
                    : actionType === "approve"
                    ? "Confirm Approval"
                    : "Confirm Rejection"}
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminShortlistRequestsPage;
