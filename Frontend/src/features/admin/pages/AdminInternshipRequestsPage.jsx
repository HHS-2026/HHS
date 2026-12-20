
import { useEffect, useState } from "react";

import {
  getAdminInternshipRequests,
  approveAdminInternshipRequest,
  rejectAdminInternshipRequest,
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

const initialInternshipForm = {
  title: "",
  department: "",
  description: "",
  startDate: "",
  endDate: "",
  workMode: "Remote",
  instructions: "",
};

const AdminInternshipRequestsPage = () => {
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState("Pending");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [actionRequest, setActionRequest] = useState(null);
  const [actionType, setActionType] = useState("");

  const [internshipForm, setInternshipForm] = useState(
    initialInternshipForm
  );

  const [actionMessage, setActionMessage] = useState("");

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAdminInternshipRequests({
        status,
        page: currentPage,
        limit: 10,
      });

      const requestData = response.data?.requests ?? response.data;

      setRequests(Array.isArray(requestData) ? requestData : []);
      setPagination(response.data?.pagination || response.pagination || {});
    } catch (err) {
      setError(err.message || "Failed to load internship requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [status, currentPage]);

  const handleStatusChange = (newStatus) => {
    setStatus(newStatus);
    setCurrentPage(1);
    setSuccess("");
  };

  const openApproveModal = (request) => {
    setActionRequest(request);
    setActionType("approve");
    setActionMessage("");
    setError("");

    setInternshipForm(initialInternshipForm);
  };

  const openRejectModal = (request) => {
    setActionRequest(request);
    setActionType("reject");
    setActionMessage("");
    setError("");
  };

  const closeActionModal = () => {
    if (actionLoading) return;

    setActionRequest(null);
    setActionType("");
    setActionMessage("");
    setInternshipForm(initialInternshipForm);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setInternshipForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const getMaxDuration = (request) => {
    return Number(
      request?.subscription?.planSnapshot?.features
        ?.internshipDurationDays || 0
    );
  };

  const handleApproveRequest = async () => {
    const {
      title,
      description,
      startDate,
      endDate,
      workMode,
    } = internshipForm;

    if (
      !title.trim() ||
      !description.trim() ||
      !startDate ||
      !endDate ||
      !workMode
    ) {
      setError("Please fill all required internship fields.");
      return;
    }

    if (endDate < startDate) {
      setError("End date cannot be before start date.");
      return;
    }

    const maxDuration = getMaxDuration(actionRequest);

    if (maxDuration <= 0) {
      setError(
        "This subscription does not have an internship entitlement."
      );
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const payload = {
        ...internshipForm,
        title: title.trim(),
        department: internshipForm.department.trim(),
        description: description.trim(),
        instructions: internshipForm.instructions.trim(),
      };

      const response = await approveAdminInternshipRequest(
        actionRequest._id,
        payload
      );

      setSuccess(
        response.message || "Internship request approved successfully."
      );

      setSelectedRequest(null);
      setActionRequest(null);
      setActionType("");

      await fetchRequests();
    } catch (err) {
      setError(err.message || "Failed to approve internship request.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectRequest = async () => {
    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const response = await rejectAdminInternshipRequest(
        actionRequest._id,
        actionMessage
      );

      setSuccess(
        response.message || "Internship request rejected successfully."
      );

      setSelectedRequest(null);
      setActionRequest(null);
      setActionType("");

      await fetchRequests();
    } catch (err) {
      setError(err.message || "Failed to reject internship request.");
    } finally {
      setActionLoading(false);
    }
  };

  const getCandidateName = (candidate) => {
    const user = candidate?.user;

    return (
      `${candidate?.firstName || user?.firstName || ""} ${
        candidate?.lastName || user?.lastName || ""
      }`.trim() || "N/A"
    );
  };

  const getPlanTitle = (request) => {
    return (
      request?.subscription?.planSnapshot?.title || "N/A"
    );
  };

  return (
    <div className="admin-shortlist-page">
      <AdminSidebar />

      <div className="admin-shortlist-main">
        <AdminHeader />

        <div className="admin-shortlist-content">
          <div className="admin-shortlist-heading">
            <div>
              <h1>Internship Requests</h1>
              <span>
                Review candidate internship requests and assign internships
                according to subscription eligibility.
              </span>
            </div>

            <button
              type="button"
              className="admin-shortlist-refresh-btn"
              onClick={fetchRequests}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {error && <div className="shortlist-alert error">{error}</div>}
          {success && (
            <div className="shortlist-alert success">{success}</div>
          )}

          <div className="shortlist-overview">
            <div>
              <h2>Candidate Internship Requests</h2>
              <p>Manage requests submitted by candidates.</p>
            </div>

            <div className="shortlist-overview-count">
              <span>Current Page Requests</span>
              <strong>{requests.length}</strong>
            </div>
          </div>

          <div className="shortlist-toolbar">
            <div className="shortlist-filter-tabs">
              {requestStatuses.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`shortlist-filter-btn ${
                    status === item ? "active" : ""
                  }`}
                  onClick={() => handleStatusChange(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="shortlist-table-section">
            <div className="shortlist-table-wrapper">
              <table className="shortlist-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Candidate</th>
                    <th>Email</th>
                    <th>Subscription Plan</th>
                    <th>Max Duration</th>
                    <th>Request Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="8" className="shortlist-empty-state">
                        Loading internship requests...
                      </td>
                    </tr>
                  ) : requests.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="shortlist-empty-state">
                        No internship requests found.
                      </td>
                    </tr>
                  ) : (
                    requests.map((request) => (
                      <tr key={request._id}>
                        <td className="shortlist-request-id">
                          #{request._id.slice(-8)}
                        </td>

                        <td>{getCandidateName(request.candidate)}</td>

                        <td>
                          {request.candidate?.user?.email ||
                            request.candidate?.email ||
                            "N/A"}
                        </td>

                        <td>{getPlanTitle(request)}</td>

                        <td>{getMaxDuration(request)} days</td>

                        <td className="shortlist-date">
                          {request.createdAt
                            ? new Date(
                                request.createdAt
                              ).toLocaleDateString()
                            : "N/A"}
                        </td>

                        <td>
                          <span
                            className={`shortlist-status status-${(
                              request.status || ""
                            ).toLowerCase()}`}
                          >
                            {request.status || "N/A"}
                          </span>
                        </td>

                        <td>
                          <div className="shortlist-actions">
                            <button
                              type="button"
                              className="shortlist-view-btn"
                              onClick={() => setSelectedRequest(request)}
                            >
                              View Details
                            </button>

                            {request.status === "Pending" && (
                              <>
                                <button
                                  type="button"
                                  className="shortlist-approve-btn"
                                  onClick={() => openApproveModal(request)}
                                >
                                  Approve
                                </button>

                                <button
                                  type="button"
                                  className="shortlist-reject-btn"
                                  onClick={() => openRejectModal(request)}
                                >
                                  Reject
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {selectedRequest && (
              <div
                className="shortlist-modal-overlay"
                onClick={() => setSelectedRequest(null)}
              >
                <div
                  className="shortlist-details-modal"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="shortlist-modal-header">
                    <div>
                      <p>INTERNSHIP REQUEST DETAILS</p>
                      <h2>Request Information</h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedRequest(null)}
                    >
                      ×
                    </button>
                  </div>

                  <div className="shortlist-modal-content">
                    <div>
                      <span>Request ID</span>
                      <strong>{selectedRequest._id}</strong>
                    </div>

                    <div>
                      <span>Request Status</span>
                      <strong>{selectedRequest.status}</strong>
                    </div>

                    <div>
                      <span>Candidate</span>
                      <strong>
                        {getCandidateName(selectedRequest.candidate)}
                      </strong>
                    </div>

                    <div>
                      <span>Email</span>
                      <strong>
                        {selectedRequest.candidate?.user?.email ||
                          selectedRequest.candidate?.email ||
                          "N/A"}
                      </strong>
                    </div>

                    <div>
                      <span>Subscription Plan</span>
                      <strong>{getPlanTitle(selectedRequest)}</strong>
                    </div>

                    <div>
                      <span>Maximum Internship Duration</span>
                      <strong>
                        {getMaxDuration(selectedRequest)} days
                      </strong>
                    </div>

                    <div>
                      <span>Request Date</span>
                      <strong>
                        {selectedRequest.createdAt
                          ? new Date(
                              selectedRequest.createdAt
                            ).toLocaleString()
                          : "N/A"}
                      </strong>
                    </div>

                    <div>
                      <span>Reviewed At</span>
                      <strong>
                        {selectedRequest.adminResponse?.reviewedAt
                          ? new Date(
                              selectedRequest.adminResponse.reviewedAt
                            ).toLocaleString()
                          : "Not reviewed"}
                      </strong>
                    </div>

                    <div className="shortlist-modal-message">
                      <span>Admin Response</span>
                      <strong>
                        {selectedRequest.adminResponse?.message ||
                          "No response yet."}
                      </strong>
                    </div>

                    {selectedRequest.internship && (
                      <>
                        <div>
                          <span>Internship Title</span>
                          <strong>
                            {selectedRequest.internship.title || "N/A"}
                          </strong>
                        </div>

                        <div>
                          <span>Start Date</span>
                          <strong>
                            {selectedRequest.internship.startDate
                              ? new Date(
                                  selectedRequest.internship.startDate
                                ).toLocaleDateString()
                              : "N/A"}
                          </strong>
                        </div>

                        <div>
                          <span>End Date</span>
                          <strong>
                            {selectedRequest.internship.endDate
                              ? new Date(
                                  selectedRequest.internship.endDate
                                ).toLocaleDateString()
                              : "N/A"}
                          </strong>
                        </div>
                      </>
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
                </div>
              </div>
            )}

            {actionRequest && (
              <div
                className="shortlist-modal-overlay"
                onClick={closeActionModal}
              >
                <div
                  className="shortlist-action-modal"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="shortlist-modal-header">
                    <div>
                      <p>
                        {actionType === "approve"
                          ? "ASSIGN INTERNSHIP"
                          : "REJECT REQUEST"}
                      </p>

                      <h2>
                        {actionType === "approve"
                          ? "Approve Internship Request"
                          : "Reject Internship Request"}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={closeActionModal}
                      disabled={actionLoading}
                    >
                      ×
                    </button>
                  </div>

                  <div className="shortlist-action-content">
                    <p>
                      Candidate:{" "}
                      <strong>
                        {getCandidateName(actionRequest.candidate)}
                      </strong>
                      <br />
                      Subscription:{" "}
                      <strong>{getPlanTitle(actionRequest)}</strong>
                      <br />
                      Maximum Duration:{" "}
                      <strong>{getMaxDuration(actionRequest)} days</strong>
                    </p>

                    {actionType === "approve" && (
                      <>
                        <label>Internship Title *</label>
                        <input
                          type="text"
                          name="title"
                          maxLength={150}
                          placeholder="Enter internship title"
                          value={internshipForm.title}
                          onChange={handleFormChange}
                        />

                        <label>Department</label>
                        <input
                          type="text"
                          name="department"
                          maxLength={120}
                          placeholder="Enter department"
                          value={internshipForm.department}
                          onChange={handleFormChange}
                        />

                        <label>Description *</label>
                        <textarea
                          name="description"
                          maxLength={5000}
                          placeholder="Describe the internship..."
                          value={internshipForm.description}
                          onChange={handleFormChange}
                        />

                        <label>Start Date *</label>
                        <input
                          type="date"
                          name="startDate"
                          value={internshipForm.startDate}
                          onChange={handleFormChange}
                        />

                        <label>End Date *</label>
                        <input
                          type="date"
                          name="endDate"
                          min={internshipForm.startDate || undefined}
                          value={internshipForm.endDate}
                          onChange={handleFormChange}
                        />

                        <label>Work Mode *</label>
                        <select
                          name="workMode"
                          value={internshipForm.workMode}
                          onChange={handleFormChange}
                        >
                          <option value="Remote">Remote</option>
                          <option value="On-site">On-site</option>
                          <option value="Hybrid">Hybrid</option>
                        </select>

                        <label>Instructions</label>
                        <textarea
                          name="instructions"
                          maxLength={3000}
                          placeholder="Additional instructions for candidate..."
                          value={internshipForm.instructions}
                          onChange={handleFormChange}
                        />
                      </>
                    )}

                    <label>
                      {actionType === "approve"
                        ? "Admin Message (Optional)"
                        : "Rejection Reason (Optional)"}
                    </label>

                    <textarea
                      value={actionMessage}
                      onChange={(e) => setActionMessage(e.target.value)}
                      maxLength={2000}
                      placeholder="Write your message..."
                    />

                    <small>{actionMessage.length}/2000</small>
                  </div>

                  <div className="shortlist-action-footer">
                    <button
                      type="button"
                      onClick={closeActionModal}
                      disabled={actionLoading}
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      className={
                        actionType === "approve"
                          ? "shortlist-confirm-approve"
                          : "shortlist-confirm-reject"
                      }
                      disabled={actionLoading}
                      onClick={
                        actionType === "approve"
                          ? handleApproveRequest
                          : handleRejectRequest
                      }
                    >
                      {actionLoading
                        ? "Processing..."
                        : actionType === "approve"
                          ? "Confirm & Assign Internship"
                          : "Confirm Rejection"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="shortlist-table-footer">
              <p>
                Page {pagination.currentPage || currentPage} of{" "}
                {pagination.totalPages || 1}
              </p>

              <div className="shortlist-pagination">
                <button
                  type="button"
                  disabled={currentPage <= 1 || loading}
                  onClick={() => setCurrentPage((page) => page - 1)}
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={
                    loading ||
                    currentPage >= (pagination.totalPages || 1)
                  }
                >
                  {currentPage}
                </button>

                <button
                  type="button"
                  disabled={
                    loading ||
                    currentPage >= (pagination.totalPages || 1)
                  }
                  onClick={() => setCurrentPage((page) => page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminInternshipRequestsPage;
