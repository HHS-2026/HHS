
import { useEffect, useState } from "react";

import {
  getAdminInterviewRequests,
  approveAdminInterviewRequest,
  rejectAdminInterviewRequest,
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

const AdminInterviewRequestsPage = () => {
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState("Pending");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [actionRequest, setActionRequest] = useState(null);
const [actionType, setActionType] = useState("");

const [actionLoading, setActionLoading] = useState(false);
const [actionMessage, setActionMessage] = useState("");

const [interviewForm, setInterviewForm] = useState({
  scheduledAt: "",
  duration: 30,
  interviewType: "Online",
  meetingLink: "",
  location: "",
  instructions: "",
});

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAdminInterviewRequests({
        status,
        page: currentPage,
        limit: 10,
      });

      setRequests(Array.isArray(response.data) ? response.data : []);
setPagination(response.pagination || {});
    } catch (err) {
      setError(err.message || "Failed to load interview requests.");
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
  };

  const openApproveModal = (request) => {
  setActionRequest(request);
  setActionType("approve");
  setActionMessage("");

  setInterviewForm({
    scheduledAt: "",
    duration: 30,
    interviewType: "Online",
    meetingLink: "",
    location: "",
    instructions: "",
  });
};

const openRejectModal = (request) => {
  setActionRequest(request);
  setActionType("reject");
  setActionMessage("");
};

const closeActionModal = () => {
  if (actionLoading) return;

  setActionRequest(null);
  setActionType("");
  setActionMessage("");
};

const handleInterviewFormChange = (e) => {
  const { name, value } = e.target;

  setInterviewForm((previous) => ({
    ...previous,
    [name]: value,
  }));
};

const handleApproveRequest = async () => {
  if (!interviewForm.scheduledAt) {
    setError("Please select interview date and time.");
    return;
  }

  if (new Date(interviewForm.scheduledAt) <= new Date()) {
    setError("Interview date and time must be in the future.");
    return;
  }

  if (
    interviewForm.interviewType === "Online" &&
    !interviewForm.meetingLink.trim()
  ) {
    setError("Meeting link is required for an online interview.");
    return;
  }

  if (
    interviewForm.interviewType === "On-site" &&
    !interviewForm.location.trim()
  ) {
    setError("Interview location is required for an on-site interview.");
    return;
  }

  try {
    setActionLoading(true);
    setError("");

    const payload = {
      ...interviewForm,
      scheduledAt: new Date(interviewForm.scheduledAt).toISOString(),
      duration: Number(interviewForm.duration),
      message: actionMessage,
    };

    const response = await approveAdminInterviewRequest(
      actionRequest._id,
      payload
    );

    setSuccess(
      response.message || "Interview request approved successfully."
    );

    setSelectedRequest(null);
    closeActionModal();

    await fetchRequests();
  } catch (err) {
    setError(err.message || "Failed to approve interview request.");
  } finally {
    setActionLoading(false);
  }
};

const handleRejectRequest = async () => {
  try {
    setActionLoading(true);
    setError("");

    const response = await rejectAdminInterviewRequest(
      actionRequest._id,
      actionMessage
    );

    setSuccess(
      response.message || "Interview request rejected successfully."
    );

    setSelectedRequest(null);
    closeActionModal();

    await fetchRequests();
  } catch (err) {
    setError(err.message || "Failed to reject interview request.");
  } finally {
    setActionLoading(false);
  }
};

  return (
    <div className="admin-shortlist-page">
      <AdminSidebar />

      <div className="admin-shortlist-main">
        <AdminHeader />

        <div className="admin-shortlist-content">
          <div className="admin-shortlist-heading">
            <div>
              <h1>Interview Requests</h1>
              <span>
                Review and manage company requests for HHS-administered
                interviews.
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
          {success && <div className="shortlist-alert success">{success}</div>}

          <div className="shortlist-overview">
            <div>
              <h2>Company Interview Requests</h2>
              <p>Requests submitted to HHS Admin for interviews.</p>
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
                    <th>Company</th>
                    <th>Candidate</th>
                    <th>Job Position</th>
                    <th>Request Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="shortlist-empty-state">
                        Loading interview requests...
                      </td>
                    </tr>
                  ) : requests.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="shortlist-empty-state">
                        No interview requests found.
                      </td>
                    </tr>
                  ) : (
                    requests.map((request) => (
                      <tr key={request._id}>
                        <td className="shortlist-request-id">
                          #{request._id.slice(-8)}
                        </td>

                        <td>
                          {request.company?.brandName ||
request.company?.companyName ||
request.company?.name ||
"N/A"}
                        </td>

                        <td>
                          {request.candidate?.firstName || ""}{" "}
                          {request.candidate?.lastName || ""}
                        </td>

                        <td>
                          {request.application?.job?.title || "N/A"}
                        </td>

                        <td className="shortlist-date">
                          {request.createdAt
                            ? new Date(request.createdAt).toLocaleDateString()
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
          <p>INTERVIEW REQUEST DETAILS</p>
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
  <span>Company</span>
  <strong>
    {selectedRequest.company?.brandName ||
      selectedRequest.company?.companyName ||
      selectedRequest.company?.name ||
      selectedRequest.company?.user?.firstName ||
      "N/A"}
  </strong>
</div>

        <div>
          <span>Candidate</span>
          <strong>
            {selectedRequest.candidate?.firstName || ""}{" "}
            {selectedRequest.candidate?.lastName || ""}
          </strong>
        </div>

        <div>
          <span>Job Position</span>
          <strong>
            {selectedRequest.application?.job?.title || "N/A"}
          </strong>
        </div>

       <div>
  <span>Requested By</span>
  <strong>
    {selectedRequest.requestedBy
      ? `${selectedRequest.requestedBy.firstName || ""} ${
          selectedRequest.requestedBy.lastName || ""
        }`.trim() ||
        selectedRequest.requestedBy.email ||
        "N/A"
      : "N/A"}
  </strong>
</div>

        <div>
          <span>Request Date</span>
          <strong>
            {selectedRequest.createdAt
              ? new Date(selectedRequest.createdAt).toLocaleString()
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
            {selectedRequest.adminResponse?.message || "No response yet."}
          </strong>
        </div>

        {selectedRequest.interview && (
          <>
            <div className="shortlist-modal-message">
              <span>Scheduled Interview</span>
              <strong>
                {new Date(
                  selectedRequest.interview.scheduledAt
                ).toLocaleString()}
              </strong>
            </div>

            <div>
              <span>Duration</span>
              <strong>
                {selectedRequest.interview.duration} minutes
              </strong>
            </div>

            <div>
              <span>Interview Type</span>
              <strong>
                {selectedRequest.interview.interviewType}
              </strong>
            </div>

            <div>
              <span>Interview Status</span>
              <strong>
                {selectedRequest.interview.status}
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
              ? "SCHEDULE INTERVIEW"
              : "REJECT REQUEST"}
          </p>

          <h2>
            {actionType === "approve"
              ? "Approve Interview Request"
              : "Reject Interview Request"}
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
          Company:{" "}
          <strong>
            {actionRequest.company?.companyName ||
              actionRequest.company?.name ||
              "N/A"}
          </strong>
          <br />
          Candidate:{" "}
          <strong>
            {actionRequest.candidate?.firstName || ""}{" "}
            {actionRequest.candidate?.lastName || ""}
          </strong>
        </p>

        {actionType === "approve" && (
          <>
            <label>Interview Date & Time *</label>
            <input
              type="datetime-local"
              name="scheduledAt"
              value={interviewForm.scheduledAt}
              onChange={handleInterviewFormChange}
              min={new Date(Date.now() + 60000)
                .toISOString()
                .slice(0, 16)}
            />

            <label>Duration (Minutes) *</label>
            <input
              type="number"
              name="duration"
              min="15"
              max="240"
              value={interviewForm.duration}
              onChange={handleInterviewFormChange}
            />

            <label>Interview Type *</label>
            <select
              name="interviewType"
              value={interviewForm.interviewType}
              onChange={handleInterviewFormChange}
            >
              <option value="Online">Online</option>
              <option value="On-site">On-site</option>
            </select>

            {interviewForm.interviewType === "Online" && (
              <>
                <label>Meeting Link *</label>
                <input
                  type="url"
                  name="meetingLink"
                  placeholder="https://meet.google.com/..."
                  value={interviewForm.meetingLink}
                  onChange={handleInterviewFormChange}
                />
              </>
            )}

            {interviewForm.interviewType === "On-site" && (
              <>
                <label>Interview Location *</label>
                <input
                  type="text"
                  name="location"
                  placeholder="Enter interview location"
                  value={interviewForm.location}
                  onChange={handleInterviewFormChange}
                />
              </>
            )}

            <label>Interview Instructions</label>
            <textarea
              name="instructions"
              maxLength={2000}
              placeholder="Additional instructions for candidate..."
              value={interviewForm.instructions}
              onChange={handleInterviewFormChange}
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
              ? "Confirm & Schedule Interview"
              : "Confirm Rejection"}
        </button>
      </div>
    </div>
  </div>
)}

         
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminInterviewRequestsPage;
