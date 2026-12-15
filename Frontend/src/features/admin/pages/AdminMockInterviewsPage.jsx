import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  CalendarDays,
  Clock3,
  Video,
  MapPin,
  Check,
  X,
  Star,
  MessageSquare,
} from "lucide-react";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import "./AdminMockInterviewsPage.css";

import {
  getMockInterviewRequests,
  getAllMockInterviews,
  reviewMockInterviewRequest,
  updateMockInterview,
  submitMockInterviewFeedback,
} from "../services/adminService";



const STATUSES = [
  "All",
  "Pending",
  "Scheduled",
  "Accepted",
  "Reschedule Requested",
  "Completed",
  "Declined",
  "Cancelled",
  "Rejected",
];

const getCandidateName = (candidate) => {
  if (!candidate) return "Unknown Candidate";
  return `${candidate.firstName || ""} ${candidate.lastName || ""}`.trim() || "Unknown Candidate";
};

const formatDate = (date) => {
  if (!date) return "Not scheduled";

  return new Date(date).toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const toLocalDateTime = (date) => {
  if (!date) return "";

  const value = new Date(date);
  const offset = value.getTimezoneOffset() * 60000;

  return new Date(value.getTime() - offset)
    .toISOString()
    .slice(0, 16);
};

const getErrorMessage = (error) =>
  error?.message || "Something went wrong. Please try again.";

function AdminMockInterviewsPage() {
  const [activeTab, setActiveTab] = useState("requests");
  const [requests, setRequests] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [scheduleRequest, setScheduleRequest] = useState(null);
  const [rejectRequest, setRejectRequest] = useState(null);
  const [rescheduleInterview, setRescheduleInterview] = useState(null);
  const [feedbackInterview, setFeedbackInterview] = useState(null);

  const [scheduleForm, setScheduleForm] = useState({
    scheduledAt: "",
    duration: "30",
    interviewType: "Online",
    meetingLink: "",
    location: "",
    instructions: "",
  });

  const [rejectionReason, setRejectionReason] = useState("");

  const [feedbackForm, setFeedbackForm] = useState({
    comment: "",
    rating: "5",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [requestResult, interviewResult] = await Promise.all([
        getMockInterviewRequests("Pending"),
        getAllMockInterviews(statusFilter),
      ]);

      setRequests(
        Array.isArray(requestResult?.data) ? requestResult.data : []
      );

      setInterviews(
        Array.isArray(interviewResult?.data) ? interviewResult.data : []
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredRequests = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return requests;

    return requests.filter((item) => {
      const candidate = item.candidate || {};

      return [
        getCandidateName(candidate),
        candidate.contactEmail,
        candidate.phone,
        candidate.targetRole,
        item.requestMessage,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [requests, search]);

  const filteredInterviews = useMemo(() => {
  const statusFiltered =
    statusFilter === "All"
      ? interviews
      : interviews.filter(
          (item) => item.status === statusFilter
        );

  const term = search.trim().toLowerCase();

  if (!term) return statusFiltered;

  return statusFiltered.filter((item) => {
    const candidateName = item.candidate
      ? `${item.candidate.firstName || ""} ${
          item.candidate.lastName || ""
        }`.toLowerCase()
      : "";

    const email = (
      item.candidate?.contactEmail || ""
    ).toLowerCase();

    const targetRole = (
      item.candidate?.targetRole || ""
    ).toLowerCase();

    return (
      candidateName.includes(term) ||
      email.includes(term) ||
      targetRole.includes(term)
    );
  });
}, [interviews, statusFilter, search]);

  const showSuccess = (message) => {
    setSuccess(message);
    setError("");
  };

  const openScheduleModal = (request) => {
    setScheduleRequest(request);
    setScheduleForm({
      scheduledAt: "",
      duration: "30",
      interviewType: "Online",
      meetingLink: "",
      location: "",
      instructions: "",
    });
  };

  const handleApprove = async (event) => {
    event.preventDefault();

    if (!scheduleRequest) return;

    if (
      scheduleForm.interviewType === "Online" &&
      !scheduleForm.meetingLink.trim()
    ) {
      setError("Online interview ke liye meeting link required hai.");
      return;
    }

    if (
      scheduleForm.interviewType === "On-site" &&
      !scheduleForm.location.trim()
    ) {
      setError("On-site interview ke liye location required hai.");
      return;
    }

    setActionLoading(true);
    setError("");

    try {
      await reviewMockInterviewRequest(scheduleRequest._id, {
        action: "approve",
        scheduledAt: new Date(scheduleForm.scheduledAt).toISOString(),
        duration: Number(scheduleForm.duration),
        interviewType: scheduleForm.interviewType,
        meetingLink: scheduleForm.meetingLink.trim(),
        location: scheduleForm.location.trim(),
        instructions: scheduleForm.instructions.trim(),
      });

      setScheduleRequest(null);
      showSuccess("Mock interview successfully scheduled.");
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (event) => {
    event.preventDefault();

    if (!rejectRequest) return;

    setActionLoading(true);
    setError("");

    try {
      await reviewMockInterviewRequest(rejectRequest._id, {
        action: "reject",
        rejectionReason: rejectionReason.trim(),
      });

      setRejectRequest(null);
      setRejectionReason("");
      showSuccess("Mock interview request rejected.");
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleReschedule = async (event) => {
    event.preventDefault();

    if (!rescheduleInterview) return;

    if (
      scheduleForm.interviewType === "Online" &&
      !scheduleForm.meetingLink.trim()
    ) {
      setError("Online interview ke liye meeting link required hai.");
      return;
    }

    if (
      scheduleForm.interviewType === "On-site" &&
      !scheduleForm.location.trim()
    ) {
      setError("On-site interview ke liye location required hai.");
      return;
    }

    setActionLoading(true);
    setError("");

    try {
      await updateMockInterview(rescheduleInterview._id, {
        scheduledAt: new Date(scheduleForm.scheduledAt).toISOString(),
        duration: Number(scheduleForm.duration),
        interviewType: scheduleForm.interviewType,
        meetingLink: scheduleForm.meetingLink.trim(),
        location: scheduleForm.location.trim(),
        instructions: scheduleForm.instructions.trim(),
      });

      setRescheduleInterview(null);
      showSuccess("Interview schedule updated.");
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleComplete = async (interview) => {
    const confirmed = window.confirm(
      "Mark this mock interview as completed?"
    );

    if (!confirmed) return;

    setActionLoading(true);
    setError("");

    try {
      await updateMockInterview(interview._id, {
        action: "complete",
      });

      showSuccess("Interview marked as completed. You can now submit feedback.");
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async (interview) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this interview?"
    );

    if (!confirmed) return;

    setActionLoading(true);
    setError("");

    try {
      await updateMockInterview(interview._id, {
        action: "cancel",
      });

      showSuccess("Interview cancelled.");
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleFeedback = async (event) => {
    event.preventDefault();

    if (!feedbackInterview) return;

    setActionLoading(true);
    setError("");

    try {
      await submitMockInterviewFeedback(feedbackInterview._id, {
        comment: feedbackForm.comment.trim(),
        rating: Number(feedbackForm.rating),
      });

      setFeedbackInterview(null);
      setFeedbackForm({ comment: "", rating: "5" });
      showSuccess("Interview feedback submitted successfully.");
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  const openRescheduleModal = (interview) => {
    setRescheduleInterview(interview);
    setScheduleForm({
      scheduledAt: toLocalDateTime(interview.scheduledAt),
      duration: String(interview.duration || 30),
      interviewType: interview.interviewType || "Online",
      meetingLink: interview.meetingLink || "",
      location: interview.location || "",
      instructions: interview.instructions || "",
    });
  };

  const currentItems =
    activeTab === "requests" ? filteredRequests : filteredInterviews;

  return (
    <div className="admin-dashboard admin-mock-page">
      <AdminSidebar />

       <main className="admin-main">
        <AdminHeader />

        <section className="admin-mock-content">
          <div className="admin-mock-heading">
            <div>
              <span className="admin-mock-eyebrow">ADMIN MANAGEMENT</span>
              <h1>Mock Interviews</h1>
              <p>
                Review candidate requests, schedule interviews and manage feedback.
              </p>
            </div>

            <button
              type="button"
              className="admin-mock-refresh"
              onClick={loadData}
              disabled={loading || actionLoading}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          <div className="admin-mock-stats">
            <div className="admin-mock-stat">
              <span>Pending Requests</span>
              <strong>{requests.length}</strong>
            </div>

            <div className="admin-mock-stat">
              <span>Scheduled / Accepted</span>
              <strong>
                {
                  interviews.filter((item) =>
                    ["Scheduled", "Accepted"].includes(item.status)
                  ).length
                }
              </strong>
            </div>

            <div className="admin-mock-stat">
              <span>Completed</span>
              <strong>
                {
                  interviews.filter((item) => item.status === "Completed")
                    .length
                }
              </strong>
            </div>
          </div>

          {error && (
            <div className="admin-mock-alert error">
              {error}
              <button type="button" onClick={() => setError("")}>
                <X size={15} />
              </button>
            </div>
          )}

          {success && (
            <div className="admin-mock-alert success">
              {success}
              <button type="button" onClick={() => setSuccess("")}>
                <X size={15} />
              </button>
            </div>
          )}

          <div className="admin-mock-toolbar">
            <div className="admin-mock-tabs">
              <button
                type="button"
                className={activeTab === "requests" ? "active" : ""}
                onClick={() => {
                  setActiveTab("requests");
                  setSearch("");
                  setSuccess("");
                }}
              >
                Pending Requests
                <span>{requests.length}</span>
              </button>

              <button
                type="button"
                className={activeTab === "interviews" ? "active" : ""}
                onClick={() => {
                  setActiveTab("interviews");
                  setSearch("");
                  setSuccess("");
                }}
              >
                All Interviews
              </button>
            </div>

            <div className="admin-mock-filters">
              {activeTab === "interviews" && (
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Filter interview status"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status === "All" ? "All Statuses" : status}
                    </option>
                  ))}
                </select>
              )}

              <label className="admin-mock-search">
                <Search size={17} />
                <input
                  type="search"
                  placeholder="Search candidate..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
            </div>
          </div>

          {loading ? (
            <div className="admin-mock-empty">Loading mock interviews...</div>
          ) : currentItems.length === 0 ? (
            <div className="admin-mock-empty">
              <CalendarDays size={30} />
              <h3>No records found</h3>
              <p>
                {activeTab === "requests"
                  ? "There are no pending mock interview requests."
                  : "No interviews match the selected filter."}
              </p>
            </div>
          ) : (
            <div className="admin-mock-list">
              {currentItems.map((interview) => {
                const candidate = interview.candidate || {};
                const isRequest = activeTab === "requests";

                return (
                  <article className="admin-mock-card" key={interview._id}>
                    <div className="admin-mock-card-top">
                      <div className="admin-mock-candidate">
                        <div className="admin-mock-avatar">
                          {candidate.photo ? (
                            <img
                              src={candidate.photo}
                              alt={getCandidateName(candidate)}
                            />
                          ) : (
                            getCandidateName(candidate).charAt(0).toUpperCase()
                          )}
                        </div>

                        <div>
                          <h3>{getCandidateName(candidate)}</h3>
                          <p>{candidate.targetRole || candidate.headline || "Candidate"}</p>
                        </div>
                      </div>

                      <span
                        className={`admin-mock-status ${String(
                          interview.status || "Pending"
                        )
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {interview.status || "Pending"}
                      </span>
                    </div>

                    <div className="admin-mock-details">
                      {candidate.contactEmail && (
                        <div>
                          <span>Email</span>
                          <strong>{candidate.contactEmail}</strong>
                        </div>
                      )}

                      {candidate.phone && (
                        <div>
                          <span>Phone</span>
                          <strong>{candidate.phone}</strong>
                        </div>
                      )}

                      <div>
                        <span>{isRequest ? "Requested On" : "Interview Date"}</span>
                        <strong>
                          {formatDate(
                            isRequest ? interview.createdAt : interview.scheduledAt
                          )}
                        </strong>
                      </div>

                      {!isRequest && (
                        <div>
                          <span>Duration</span>
                          <strong>{interview.duration || 30} minutes</strong>
                        </div>
                      )}

                      {!isRequest && (
                        <div>
                          <span>Interview Type</span>
                          <strong>
                            {interview.interviewType === "On-site" ? (
                              <><MapPin size={14} /> On-site</>
                            ) : (
                              <><Video size={14} /> Online</>
                            )}
                          </strong>
                        </div>
                      )}
                    </div>

                    {isRequest ? (
                      interview.requestMessage ? (
                        <div className="admin-mock-message">
                          <span>Candidate's Message</span>
                          <p>{interview.requestMessage}</p>
                        </div>
                      ) : (
                        <div className="admin-mock-message muted">
                          No additional message provided.
                        </div>
                      )
                    ) : (
                      <>
                        {interview.instructions && (
                          <div className="admin-mock-message">
                            <span>Instructions</span>
                            <p>{interview.instructions}</p>
                          </div>
                        )}

                        {interview.candidateResponse?.message && (
                          <div className="admin-mock-message">
                            <span>Candidate Response</span>
                            <p>{interview.candidateResponse.message}</p>
                          </div>
                        )}

                        {interview.status === "Reschedule Requested" &&
                          interview.candidateResponse?.requestedDate && (
                            <div className="admin-mock-requested-date">
                              <Clock3 size={15} />
                              Requested date:{" "}
                              {formatDate(
                                interview.candidateResponse.requestedDate
                              )}
                            </div>
                          )}

                        {interview.feedback?.comment && (
                          <div className="admin-mock-feedback-preview">
                            <strong>
                              Feedback · {interview.feedback.rating}/5
                            </strong>
                            <p>{interview.feedback.comment}</p>
                          </div>
                        )}
                      </>
                    )}

                    <div className="admin-mock-card-actions">
                      {isRequest ? (
                        <>
                          <button
                            type="button"
                            className="admin-mock-btn primary"
                            onClick={() => openScheduleModal(interview)}
                            disabled={actionLoading}
                          >
                            <CalendarDays size={15} />
                            Approve & Schedule
                          </button>

                          <button
                            type="button"
                            className="admin-mock-btn danger"
                            onClick={() => {
                              setRejectRequest(interview);
                              setRejectionReason("");
                            }}
                            disabled={actionLoading}
                          >
                            <X size={15} />
                            Reject
                          </button>
                        </>
                      ) : (
                        <>
                          {["Scheduled", "Accepted", "Reschedule Requested"].includes(
                            interview.status
                          ) && (
                            <>
                              <button
                                type="button"
                                className="admin-mock-btn secondary"
                                onClick={() => openRescheduleModal(interview)}
                                disabled={actionLoading}
                              >
                                <CalendarDays size={15} />
                                Reschedule
                              </button>

                              <button
                                type="button"
                                className="admin-mock-btn primary"
                                onClick={() => handleComplete(interview)}
                                disabled={actionLoading}
                              >
                                <Check size={15} />
                                Complete
                              </button>

                              <button
                                type="button"
                                className="admin-mock-btn danger"
                                onClick={() => handleCancel(interview)}
                                disabled={actionLoading}
                              >
                                <X size={15} />
                                Cancel
                              </button>
                            </>
                          )}

                          {interview.status === "Completed" && (
                            <button
                              type="button"
                              className="admin-mock-btn primary"
                              onClick={() => {
                                setFeedbackInterview(interview);
                                setFeedbackForm({
                                  comment: interview.feedback?.comment || "",
                                  rating: String(interview.feedback?.rating || 5),
                                });
                              }}
                              disabled={actionLoading}
                            >
                              <MessageSquare size={15} />
                              {interview.feedback?.comment
                                ? "Update Feedback"
                                : "Add Feedback"}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {(scheduleRequest || rescheduleInterview) && (
        <div className="admin-mock-modal-backdrop">
          <form
            className="admin-mock-modal"
            onSubmit={
              scheduleRequest ? handleApprove : handleReschedule
            }
          >
            <div className="admin-mock-modal-heading">
              <div>
                <span>INTERVIEW SCHEDULING</span>
                <h2>
                  {scheduleRequest ? "Approve & Schedule" : "Reschedule Interview"}
                </h2>
                <p>
                  {getCandidateName(
                    (scheduleRequest || rescheduleInterview).candidate
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setScheduleRequest(null);
                  setRescheduleInterview(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <label>
              Interview Date & Time
              <input
                type="datetime-local"
                required
                min={toLocalDateTime(new Date(Date.now() + 60000))}
                value={scheduleForm.scheduledAt}
                onChange={(event) =>
                  setScheduleForm((prev) => ({
                    ...prev,
                    scheduledAt: event.target.value,
                  }))
                }
              />
            </label>

            <div className="admin-mock-form-row">
              <label>
                Duration
                <select
                  value={scheduleForm.duration}
                  onChange={(event) =>
                    setScheduleForm((prev) => ({
                      ...prev,
                      duration: event.target.value,
                    }))
                  }
                >
                  {[15, 30, 45, 60, 90, 120, 180, 240].map((value) => (
                    <option key={value} value={value}>
                      {value} minutes
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Interview Type
                <select
                  value={scheduleForm.interviewType}
                  onChange={(event) =>
                    setScheduleForm((prev) => ({
                      ...prev,
                      interviewType: event.target.value,
                    }))
                  }
                >
                  <option value="Online">Online</option>
                  <option value="On-site">On-site</option>
                </select>
              </label>
            </div>

            {scheduleForm.interviewType === "Online" ? (
              <label>
                Meeting Link
                <input
                  type="url"
                  placeholder="https://..."
                  required
                  value={scheduleForm.meetingLink}
                  onChange={(event) =>
                    setScheduleForm((prev) => ({
                      ...prev,
                      meetingLink: event.target.value,
                    }))
                  }
                />
              </label>
            ) : (
              <label>
                Interview Location
                <input
                  type="text"
                  placeholder="Enter interview location"
                  required
                  value={scheduleForm.location}
                  onChange={(event) =>
                    setScheduleForm((prev) => ({
                      ...prev,
                      location: event.target.value,
                    }))
                  }
                />
              </label>
            )}

            <label>
              Instructions (Optional)
              <textarea
                rows="3"
                maxLength="2000"
                placeholder="Add instructions for the candidate..."
                value={scheduleForm.instructions}
                onChange={(event) =>
                  setScheduleForm((prev) => ({
                    ...prev,
                    instructions: event.target.value,
                  }))
                }
              />
            </label>

            <div className="admin-mock-modal-actions">
              <button
                type="button"
                className="admin-mock-btn secondary"
                onClick={() => {
                  setScheduleRequest(null);
                  setRescheduleInterview(null);
                }}
                disabled={actionLoading}
              >
                Close
              </button>

              <button
                type="submit"
                className="admin-mock-btn primary"
                disabled={actionLoading}
              >
                {actionLoading
                  ? "Saving..."
                  : scheduleRequest
                    ? "Approve & Schedule"
                    : "Update Schedule"}
              </button>
            </div>
          </form>
        </div>
      )}

      {rejectRequest && (
        <div className="admin-mock-modal-backdrop">
          <form className="admin-mock-modal" onSubmit={handleReject}>
            <div className="admin-mock-modal-heading">
              <div>
                <span>REQUEST REVIEW</span>
                <h2>Reject Request</h2>
                <p>{getCandidateName(rejectRequest.candidate)}</p>
              </div>

              <button type="button" onClick={() => setRejectRequest(null)}>
                <X size={20} />
              </button>
            </div>

            <label>
              Rejection Reason (Optional)
              <textarea
                rows="4"
                maxLength="1000"
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value)}
                placeholder="Write a reason for rejecting this request..."
              />
            </label>

            <div className="admin-mock-modal-actions">
              <button
                type="button"
                className="admin-mock-btn secondary"
                onClick={() => setRejectRequest(null)}
                disabled={actionLoading}
              >
                Go Back
              </button>

              <button
                type="submit"
                className="admin-mock-btn danger"
                disabled={actionLoading}
              >
                {actionLoading ? "Rejecting..." : "Confirm Rejection"}
              </button>
            </div>
          </form>
        </div>
      )}

      {feedbackInterview && (
        <div className="admin-mock-modal-backdrop">
          <form className="admin-mock-modal" onSubmit={handleFeedback}>
            <div className="admin-mock-modal-heading">
              <div>
                <span>INTERVIEW REVIEW</span>
                <h2>Candidate Feedback</h2>
                <p>{getCandidateName(feedbackInterview.candidate)}</p>
              </div>

              <button
                type="button"
                onClick={() => setFeedbackInterview(null)}
              >
                <X size={20} />
              </button>
            </div>

            <label>
              Rating
              <select
                value={feedbackForm.rating}
                onChange={(event) =>
                  setFeedbackForm((prev) => ({
                    ...prev,
                    rating: event.target.value,
                  }))
                }
              >
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating} / 5
                  </option>
                ))}
              </select>
            </label>

            <div className="admin-mock-rating-preview">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star
                  key={index}
                  size={21}
                  fill={index < Number(feedbackForm.rating) ? "currentColor" : "none"}
                />
              ))}
            </div>

            <label>
              Feedback Comment
              <textarea
                rows="5"
                maxLength="3000"
                required
                value={feedbackForm.comment}
                onChange={(event) =>
                  setFeedbackForm((prev) => ({
                    ...prev,
                    comment: event.target.value,
                  }))
                }
                placeholder="Write candidate performance feedback..."
              />
            </label>

            <div className="admin-mock-modal-actions">
              <button
                type="button"
                className="admin-mock-btn secondary"
                onClick={() => setFeedbackInterview(null)}
                disabled={actionLoading}
              >
                Close
              </button>

              <button
                type="submit"
                className="admin-mock-btn primary"
                disabled={actionLoading}
              >
                {actionLoading ? "Submitting..." : "Submit Feedback"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default AdminMockInterviewsPage;