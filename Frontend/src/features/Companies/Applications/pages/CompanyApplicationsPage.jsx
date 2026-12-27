
import { useEffect, useState } from "react";
import {
  getReceivedApplications,
  updateApplicationStatus,
    updateApplicationFeedback,
     scheduleCompanyInterview,
  getCompanyInterviews,
  updateCompanyInterview,
  createCompanyShortlistRequest,
   createCompanyInterviewRequest,
   getMyCompanyInterviewRequests,
   getMyCompanyShortlistRequests,
} from "../services/companyApplicationService";
import "../styles/CompanyApplicationsPage.css";
import {
  createRecommendation,
} from "../../../../shared/recommendations/services/recommendationService";

const STATUS_OPTIONS = [
  "Pending",
  "Under Review",
  "On-Hold",
  "Shortlisted",
  "Rejected",
  "Hired",
];

const FILTER_OPTIONS = [
  "All",
  ...STATUS_OPTIONS,
];

function CompanyApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [selectedApplication, setSelectedApplication] = useState(null);

  const [statusFilter, setStatusFilter] = useState("All");

  const [feedbackMessage, setFeedbackMessage] = useState("");
const [feedbackUpdating, setFeedbackUpdating] = useState(false);
const [feedbackError, setFeedbackError] = useState("");
// Recommendation states
const [recommendationMessage, setRecommendationMessage] = useState("");
const [recommendationRelationship, setRecommendationRelationship] =
  useState("Employer");
const [workConfirmed, setWorkConfirmed] = useState(false);
const [recommendationLoading, setRecommendationLoading] = useState(false);
const [recommendationError, setRecommendationError] = useState("");
const [recommendationSuccess, setRecommendationSuccess] = useState("");
const [recommendationSubmitted, setRecommendationSubmitted] = useState(false);

// Interview states
const [interviews, setInterviews] = useState([]);
const [interviewLoading, setInterviewLoading] = useState(false);
const [interviewError, setInterviewError] = useState("");
const [interviewSuccess, setInterviewSuccess] = useState("");

const [showInterviewForm, setShowInterviewForm] = useState(false);
const [schedulingInterview, setSchedulingInterview] = useState(false);
const [updatingInterviewId, setUpdatingInterviewId] = useState(null);

const [shortlistRequestLoadingId, setShortlistRequestLoadingId] =
  useState(null);
const [shortlistRequestError, setShortlistRequestError] = useState("");
const [shortlistRequestSuccess, setShortlistRequestSuccess] = useState("");

const [interviewRequestLoadingId, setInterviewRequestLoadingId] =
  useState(null);

const [interviewRequestError, setInterviewRequestError] = useState("");
const [interviewRequestSuccess, setInterviewRequestSuccess] = useState("");
const [interviewRequestStatuses, setInterviewRequestStatuses] = useState({});

const [shortlistRequestStatuses, setShortlistRequestStatuses] =
  useState({});
const [shortlistRequests, setShortlistRequests] = useState([]);
const [selectedShortlistReview, setSelectedShortlistReview] =
  useState(null);

const [interviewForm, setInterviewForm] = useState({
  scheduledAt: "",
  duration: 30,
  interviewType: "Online",
  meetingLink: "",
  location: "",
  instructions: "",
});

  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchApplications = async (page = 1, status = statusFilter) => {
    try {
      setLoading(true);
      setError("");

      const response = await getReceivedApplications({
        page,
        limit: 10,
        status,
      });



      const result = response.data;

      setApplications(result.applications || []);

      setPagination(
        result.pagination || {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load applications."
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanyInterviews = async () => {
  try {
    setInterviewLoading(true);
    setInterviewError("");

    const response = await getCompanyInterviews();

    setInterviews(response.data?.interviews || []);
  } catch (err) {
    setInterviewError(
      err.response?.data?.message ||
        err.message ||
        "Unable to load company interviews."
    );
  } finally {
    setInterviewLoading(false);
  }
};

const fetchCompanyInterviewRequests = async () => {
  try {
    const response = await getMyCompanyInterviewRequests();

    const requests = response.data || [];
    const statuses = {};

    requests.forEach((request) => {
      const applicationId =
        request.application?._id || request.application;

      if (applicationId) {
        statuses[String(applicationId)] = request.status;
      }
    });

    setInterviewRequestStatuses(statuses);
  } catch (err) {
    setInterviewRequestError(
      err.response?.data?.message ||
        err.message ||
        "Unable to load interview request statuses."
    );
  }
};

const fetchCompanyShortlistRequests = async () => {
  try {
    const response = await getMyCompanyShortlistRequests();

    const requests = response.data || [];
    const statuses = {};

    requests.forEach((request) => {
      const applicationId =
        request.application?._id || request.application;

      if (applicationId) {
        statuses[String(applicationId)] = request.status;
      }
    });

    setShortlistRequests(requests);
    setShortlistRequestStatuses(statuses);
  } catch (err) {
    setShortlistRequestError(
      err.response?.data?.message ||
        err.message ||
        "Unable to load shortlist request statuses."
    );
  }
};

useEffect(() => {
  fetchApplications(1, statusFilter);
}, [statusFilter]);

useEffect(() => {
  fetchCompanyInterviews();
  fetchCompanyInterviewRequests();
  fetchCompanyShortlistRequests();
}, []);

  const handleStatusChange = async (applicationId, newStatus) => {
    try {
      setUpdatingId(applicationId);
      setError("");
      setSuccess("");

      await updateApplicationStatus(applicationId, newStatus);

      setApplications((previous) =>
        previous.map((application) =>
          application._id === applicationId
            ? { ...application, status: newStatus }
            : application
        )
      );

      setSelectedApplication((previous) =>
        previous?._id === applicationId
          ? { ...previous, status: newStatus }
          : previous
      );

      setSuccess("Application status updated successfully.");

      // Refresh current filtered list
      await fetchApplications(pagination.page, statusFilter);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to update application status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAdminShortlistRequest = async (applicationId) => {
  try {
    setShortlistRequestLoadingId(applicationId);
    setShortlistRequestError("");
    setShortlistRequestSuccess("");
    setError("");
    setSuccess("");

    const response = await createCompanyShortlistRequest(applicationId);
    const request = response.data;

if (request) {
  setShortlistRequestStatuses((previous) => ({
    ...previous,
    [applicationId]: request.status,
  }));

  setShortlistRequests((previous) => [
    ...previous.filter((item) => {
      const id = item.application?._id || item.application;
      return String(id) !== String(applicationId);
    }),
    request,
  ]);
}

    setShortlistRequestSuccess(
      response.message || "Shortlist request sent to HHS Admin successfully."
    );
  } catch (err) {
    setShortlistRequestError(
      err.response?.data?.message ||
        err.message ||
        "Failed to send shortlist request."
    );
  } finally {
    setShortlistRequestLoadingId(null);
  }
};

const handleAdminInterviewRequest = async (applicationId) => {
  try {
    setInterviewRequestLoadingId(applicationId);
    setInterviewRequestError("");
    setInterviewRequestSuccess("");
    setError("");
    setSuccess("");

    const response = await createCompanyInterviewRequest(applicationId);
    const request = response.data?.request;

if (request) {
  setInterviewRequestStatuses((previous) => ({
    ...previous,
    [applicationId]: request.status,
  }));
}

    setInterviewRequestSuccess(
      response.message ||
        "Interview request sent to HHS Admin successfully."
    );

  } catch (err) {
    setInterviewRequestError(
      err.response?.data?.message ||
        err.message ||
        "Failed to send interview request."
    );
  } finally {
    setInterviewRequestLoadingId(null);
  }
};


const handleFeedbackSubmit = async () => {
  if (!selectedApplication) return;

  const message = feedbackMessage.trim();

  if (!message) {
    setFeedbackError("Please enter feedback before saving.");
    return;
  }

  if (message.length > 2000) {
    setFeedbackError("Feedback cannot exceed 2000 characters.");
    return;
  }

  try {
    setFeedbackUpdating(true);
    setFeedbackError("");
    setError("");
    setSuccess("");

    const response = await updateApplicationFeedback(
      selectedApplication._id,
      message
    );

    const updatedApplication = response.data.application;

    setApplications((previous) =>
      previous.map((application) =>
        application._id === selectedApplication._id
          ? {
              ...application,
              feedback: updatedApplication.feedback,
            }
          : application
      )
    );

    setSelectedApplication((previous) =>
      previous
        ? {
            ...previous,
            feedback: updatedApplication.feedback,
          }
        : previous
    );

    setFeedbackMessage(updatedApplication.feedback?.message || message);
    setSuccess("Application feedback saved successfully.");
  } catch (err) {
    setFeedbackError(
      err.response?.data?.message ||
        err.message ||
        "Failed to save feedback."
    );
  } finally {
    setFeedbackUpdating(false);
  }
};

const handleRecommendationSubmit = async () => {
  if (!selectedApplication) return;

  if (selectedApplication.status !== "Hired") {
    setRecommendationError(
      "Recommendations are only allowed for hired candidates."
    );
    return;
  }

  const message = recommendationMessage.trim();

  if (message.length < 30) {
    setRecommendationError(
      "Recommendation must contain at least 30 characters."
    );
    return;
  }

  if (message.length > 2000) {
    setRecommendationError(
      "Recommendation cannot exceed 2000 characters."
    );
    return;
  }

  if (!workConfirmed) {
    setRecommendationError(
      "Please confirm that the candidate actually worked with your company."
    );
    return;
  }

  try {
    setRecommendationLoading(true);
    setRecommendationError("");
    setRecommendationSuccess("");

    await createRecommendation({
      applicationId: selectedApplication._id,
      message,
      relationship: recommendationRelationship,
      workConfirmed: true,
    });

    setRecommendationSuccess(
      "Recommendation submitted successfully. Waiting for candidate approval."
    );

    setRecommendationSubmitted(true);
    setRecommendationMessage("");
    setWorkConfirmed(false);
  } catch (err) {
    setRecommendationError(
      err.response?.data?.message ||
        err.message ||
        "Failed to submit recommendation."
    );
  } finally {
    setRecommendationLoading(false);
  }
};

const resetInterviewForm = () => {
  setInterviewForm({
    scheduledAt: "",
    duration: 30,
    interviewType: "Online",
    meetingLink: "",
    location: "",
    instructions: "",
  });

  setInterviewError("");
};

const handleScheduleInterview = async (e) => {
  e.preventDefault();

  if (!selectedApplication) return;

  const scheduledDate = new Date(interviewForm.scheduledAt);

  if (
    !interviewForm.scheduledAt ||
    Number.isNaN(scheduledDate.getTime()) ||
    scheduledDate <= new Date()
  ) {
    setInterviewError("Please select a valid future date and time.");
    return;
  }

  if (
    interviewForm.interviewType === "Online" &&
    !interviewForm.meetingLink.trim()
  ) {
    setInterviewError("Meeting link is required.");
    return;
  }

  if (
    interviewForm.interviewType === "On-site" &&
    !interviewForm.location.trim()
  ) {
    setInterviewError("Interview location is required.");
    return;
  }

  try {
    setSchedulingInterview(true);
    setInterviewError("");
    setInterviewSuccess("");

    const payload = {
      scheduledAt: scheduledDate.toISOString(),
      duration: Number(interviewForm.duration),
      interviewType: interviewForm.interviewType,
      meetingLink:
        interviewForm.interviewType === "Online"
          ? interviewForm.meetingLink.trim()
          : "",
      location:
        interviewForm.interviewType === "On-site"
          ? interviewForm.location.trim()
          : "",
      instructions: interviewForm.instructions.trim(),
    };

    await scheduleCompanyInterview(
      selectedApplication._id,
      payload
    );

    setInterviewSuccess("Interview scheduled successfully.");
    setShowInterviewForm(false);
    resetInterviewForm();

    await fetchCompanyInterviews();
  } catch (err) {
    setInterviewError(
      err.response?.data?.message ||
        err.message ||
        "Unable to schedule interview."
    );
  } finally {
    setSchedulingInterview(false);
  }
};

const handleInterviewUpdate = async (
  interviewId,
  action,
  scheduledAt = ""
) => {
  try {
    setUpdatingInterviewId(interviewId);
    setInterviewError("");
    setInterviewSuccess("");

    const payload = { action };

    if (action === "Set New Date") {
      const date = new Date(scheduledAt);

      if (
        !scheduledAt ||
        Number.isNaN(date.getTime()) ||
        date <= new Date()
      ) {
        setInterviewError("Please select a valid future date.");
        return;
      }

      payload.scheduledAt = date.toISOString();
    }

    await updateCompanyInterview(interviewId, payload);

    setInterviewSuccess("Interview updated successfully.");

    await fetchCompanyInterviews();
  } catch (err) {
    setInterviewError(
      err.response?.data?.message ||
        err.message ||
        "Unable to update interview."
    );
  } finally {
    setUpdatingInterviewId(null);
  }
};


  const changePage = (newPage) => {
    if (
      newPage < 1 ||
      newPage > pagination.totalPages
    ) {
      return;
    }

    fetchApplications(newPage, statusFilter);
  };

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const getCandidateName = (candidate) => {
    if (!candidate) return "Unknown Candidate";

    return `${candidate.firstName || ""} ${
      candidate.lastName || ""
    }`.trim() || "Unknown Candidate";
  };

  const getStatusClass = (status) => {
    return (status || "pending")
      .toLowerCase()
      .replace(/\s+/g, "-");
  };

  const formatInterviewDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const getApplicationInterviews = (applicationId) => {
  return interviews.filter((interview) => {
    const id =
      interview.application?._id || interview.application;

    return String(id) === String(applicationId);
  });
};

  return (
    <div className="company-applications-page">

      {/* Header */}
      <div className="applications-header">
        <div>
          <p className="applications-eyebrow">
            COMPANY MANAGEMENT
          </p>

          <h1>Received Applications</h1>

          <p className="applications-subtitle">
            Review candidates who have applied to your jobs.
          </p>
        </div>

        <button
          className="applications-refresh-btn"
          onClick={() => {
  fetchApplications(pagination.page);
  fetchCompanyShortlistRequests();
  fetchCompanyInterviewRequests();
  fetchCompanyInterviews();
}}
          disabled={loading}
        >
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="applications-alert error">
          {error}
        </div>
      )}

      {success && (
        <div className="applications-alert success">
          {success}
        </div>
      )}

      {shortlistRequestError && (
  <div className="applications-alert error">
    {shortlistRequestError}
  </div>
)}

{shortlistRequestSuccess && (
  <div className="applications-alert success">
    {shortlistRequestSuccess}
  </div>
)}

{interviewRequestError && (
  <div className="applications-alert error">
    {interviewRequestError}
  </div>
)}

{interviewRequestSuccess && (
  <div className="applications-alert success">
    {interviewRequestSuccess}
  </div>
)}

      {/* Statistics */}
      <div className="applications-stats">
        <div className="application-stat-card">
          <span>Total Applications</span>
          <strong>{pagination.total}</strong>
        </div>

        <div className="application-stat-card">
          <span>Pending</span>
          <strong>
            {applications.filter(
              (item) => item.status === "Pending"
            ).length}
          </strong>
        </div>

        <div className="application-stat-card">
          <span>Shortlisted</span>
          <strong>
            {applications.filter(
              (item) => item.status === "Shortlisted"
            ).length}
          </strong>
        </div>
      </div>

      {/* Filters */}
      <div className="applications-toolbar">
        <div>
          <h2>Applications List</h2>
          <p>Manage and review submitted applications.</p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="applications-filter"
        >
          {FILTER_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status === "All"
                ? "All Applications"
                : status}
            </option>
          ))}
        </select>
      </div>

      {/* Applications Table */}
      <div className="applications-table-wrapper">
        {loading ? (
          <div className="applications-empty">
            Loading applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="applications-empty">
            <h3>No Applications Found</h3>
            <p>
              No candidates have applied under this filter yet.
            </p>
          </div>
        ) : (
          <table className="applications-table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Job Position</th>
                <th>Applied Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {applications.map((application) => {
                const candidate = application.candidate;
                const job = application.job;

                const applicationInterviews = getApplicationInterviews(
  application._id
);

const hasActiveInterview = applicationInterviews.some((interview) =>
  ["Scheduled", "Accepted", "Reschedule Requested"].includes(
    interview.status
  )
);

const requestStatus = interviewRequestStatuses[application._id];

const shortlistRequestStatus =
  shortlistRequestStatuses[application._id];
  const shortlistRequest = shortlistRequests.find((request) => {
  const requestApplicationId =
    request.application?._id || request.application;

  return String(requestApplicationId) === String(application._id);
});

                return (
                  <tr key={application._id}>
                    <td>
                      <div className="application-candidate">
                        <div className="candidate-avatar">
                          {getCandidateName(candidate)
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div>
                          <strong>
                            {getCandidateName(candidate)}
                          </strong>

                          <span>
                            {candidate?.user?.email || "No email"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="application-job">
                        <strong>
                          {job?.title || "Job unavailable"}
                        </strong>

                        <span>
                          {job?.employmentType || "N/A"}
                          {" · "}
                          {job?.workMode || "N/A"}
                        </span>
                      </div>
                    </td>

                    <td>
                      {formatDate(application.createdAt)}
                    </td>

                    <td>
                      <span
                        className={`application-status ${getStatusClass(
                          application.status
                        )}`}
                      >
                        {application.status || "Pending"}
                      </span>
                    </td>

                    <td>
                      <button
  className="application-view-btn"
  onClick={() => {
    setSelectedApplication(application);
    setFeedbackMessage(application.feedback?.message || "");
    setFeedbackError("");
    setError("");
    setSuccess("");
    setRecommendationMessage("");
setRecommendationRelationship("Employer");
setWorkConfirmed(false);
setRecommendationError("");
setRecommendationSuccess("");
setRecommendationSubmitted(false);
  }}
>
  View Details
</button>
<button
  type="button"
  className="application-view-btn"
  onClick={() =>
    handleAdminShortlistRequest(application._id)
  }
  disabled={
    shortlistRequestLoadingId === application._id ||
    shortlistRequestStatus === "Pending" ||
    shortlistRequestStatus === "Processing" ||
    shortlistRequestStatus === "Shortlisted"
  }
>
  {shortlistRequestLoadingId === application._id
    ? "Sending..."
    : shortlistRequestStatus === "Pending"
      ? "Shortlist Request Pending"
      : shortlistRequestStatus === "Processing"
        ? "Shortlist Request Processing"
        : shortlistRequestStatus === "Rejected"
          ? "Shortlist Request Rejected"
        : shortlistRequestStatus === "Shortlisted"
  ? "Candidate Shortlisted"
            : "Request Admin Shortlist"}
</button>

{shortlistRequest && (
  <button
    type="button"
    className="view-admin-review-btn"
    onClick={() => setSelectedShortlistReview(shortlistRequest)}
  >
    View Admin Review
  </button>
)}
<button
  type="button"
  className="application-view-btn"
  onClick={() => handleAdminInterviewRequest(application._id)}
  disabled={
    interviewRequestLoadingId === application._id ||
    hasActiveInterview ||
    requestStatus === "Pending"
  }
>
  {interviewRequestLoadingId === application._id
    ? "Sending..."
    : hasActiveInterview
      ? "Active Interview Exists"
      : requestStatus === "Pending"
        ? "Interview Request Pending"
        : requestStatus === "Rejected"
          ? "Interview Request Rejected"
          : "Request Admin Interview"}
</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {!loading && pagination.totalPages > 1 && (
        <div className="applications-pagination">
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>

          <div>
            <button
              onClick={() => changePage(pagination.page - 1)}
              disabled={pagination.page <= 1}
            >
              Previous
            </button>

            <button
              onClick={() => changePage(pagination.page + 1)}
              disabled={
                pagination.page >= pagination.totalPages
              }
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Application Details Modal */}
      {selectedApplication && (
        <div
          className="application-modal-overlay"
          onClick={() => setSelectedApplication(null)}
        >
          <div
            className="application-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="application-modal-header">
              <div>
                <p>APPLICATION DETAILS</p>
                <h2>Candidate Information</h2>
              </div>

              <button
                className="application-modal-close"
                onClick={() => setSelectedApplication(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="application-modal-body">
              <div className="application-detail-item">
                <span>Candidate Name</span>
                <strong>
                  {getCandidateName(
                    selectedApplication.candidate
                  )}
                </strong>
              </div>

              <div className="application-detail-item">
                <span>Email Address</span>
                <strong>
                  {selectedApplication.candidate?.user?.email ||
                    "N/A"}
                </strong>
              </div>

              <div className="application-detail-item">
                <span>Phone</span>
                <strong>
                  {selectedApplication.candidate?.phone || "N/A"}
                </strong>
              </div>

              <div className="application-detail-item">
                <span>Headline</span>
                <strong>
                  {selectedApplication.candidate?.headline ||
                    "N/A"}
                </strong>
              </div>

              <div className="application-detail-item">
                <span>Applied For</span>
                <strong>
                  {selectedApplication.job?.title || "N/A"}
                </strong>
              </div>

              <div className="application-detail-item">
                <span>Applied Date</span>
                <strong>
                  {formatDate(selectedApplication.createdAt)}
                </strong>
              </div>

              {/* Interview Management */}
<div className="application-detail-item full company-interview-section">

  <span>Interview Management</span>

  <p className="feedback-description">
    Schedule interviews and manage candidate responses.
  </p>

  {interviewError && (
    <p className="feedback-error">{interviewError}</p>
  )}

  {interviewSuccess && (
    <p className="interview-success">{interviewSuccess}</p>
  )}

  {interviewLoading ? (
    <p>Loading interviews...</p>
  ) : (
    <>
      {getApplicationInterviews(selectedApplication._id).length === 0 ? (
        <p className="interview-empty">
          No interviews scheduled for this application yet.
        </p>
      ) : (
        <div className="company-interview-list">

          {getApplicationInterviews(selectedApplication._id).map(
            (interview) => (
              <article
                className="company-interview-card"
                key={interview._id}
              >
                <div className="company-interview-card-header">
                  <div>
                    <h3>Interview Invitation</h3>

                    <span
                      className={`application-status ${getStatusClass(
                        interview.status
                      )}`}
                    >
                      {interview.status}
                    </span>
                  </div>

                  <strong>
                    {interview.duration} minutes
                  </strong>
                </div>

                <div className="interview-information">
                  <p>
                    <strong>Date:</strong>{" "}
                    {formatInterviewDate(interview.scheduledAt)}
                  </p>

                  <p>
                    <strong>Type:</strong>{" "}
                    {interview.interviewType}
                  </p>

                  {interview.meetingLink && (
                    <p>
                      <strong>Meeting Link:</strong>{" "}
                      <a
                        href={interview.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Join Meeting
                      </a>
                    </p>
                  )}

                  {interview.location && (
                    <p>
                      <strong>Location:</strong>{" "}
                      {interview.location}
                    </p>
                  )}

                  {interview.instructions && (
                    <p>
                      <strong>Instructions:</strong>{" "}
                      {interview.instructions}
                    </p>
                  )}

                  {interview.candidateResponse?.message && (
                    <p>
                      <strong>Candidate Response:</strong>{" "}
                      {interview.candidateResponse.message}
                    </p>
                  )}

                  {interview.requestedDate && (
                    <p>
                      <strong>Requested Date:</strong>{" "}
                      {formatInterviewDate(interview.requestedDate)}
                    </p>
                  )}
                </div>

                {updatingInterviewId === interview._id ? (
                  <p>Updating interview...</p>
                ) : (
                  <div className="interview-management-actions">

                    {interview.status === "Reschedule Requested" && (
                      <button
                        type="button"
                        onClick={() =>
                          handleInterviewUpdate(
                            interview._id,
                            "Approve Reschedule"
                          )
                        }
                      >
                        Approve Requested Date
                      </button>
                    )}

                    {["Scheduled", "Accepted", "Reschedule Requested"].includes(
                      interview.status
                    ) && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const value = window.prompt(
                              "Enter new interview date and time (YYYY-MM-DDTHH:mm):"
                            );

                            if (value) {
                              handleInterviewUpdate(
                                interview._id,
                                "Set New Date",
                                value
                              );
                            }
                          }}
                        >
                          Set New Date
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                "Are you sure you want to cancel this interview?"
                              )
                            ) {
                              handleInterviewUpdate(
                                interview._id,
                                "Cancel"
                              );
                            }
                          }}
                        >
                          Cancel Interview
                        </button>
                      </>
                    )}

                    {["Accepted", "Scheduled"].includes(interview.status) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              "Mark this interview as completed?"
                            )
                          ) {
                            handleInterviewUpdate(
                              interview._id,
                              "Complete"
                            );
                          }
                        }}
                      >
                        Mark Completed
                      </button>
                    )}

                  </div>
                )}
              </article>
            )
          )}

        </div>
      )}

      <button
        type="button"
        className="schedule-interview-btn"
        onClick={() => {
          setShowInterviewForm(!showInterviewForm);
          setInterviewError("");
          setInterviewSuccess("");
          resetInterviewForm();
        }}
      >
        {showInterviewForm ? "Close Scheduling Form" : "Schedule Another Interview"}
      </button>
    </>
  )}

  {/* Scheduling Form */}
  {showInterviewForm && (
    <form
      className="company-interview-form"
      onSubmit={handleScheduleInterview}
    >
      <h3>Schedule New Interview</h3>

      <label>Interview Date & Time</label>

      <input
        type="datetime-local"
        value={interviewForm.scheduledAt}
        min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
          .toISOString()
          .slice(0, 16)}
        onChange={(e) =>
          setInterviewForm({
            ...interviewForm,
            scheduledAt: e.target.value,
          })
        }
        required
      />

      <label>Duration</label>

      <select
        value={interviewForm.duration}
        onChange={(e) =>
          setInterviewForm({
            ...interviewForm,
            duration: e.target.value,
          })
        }
      >
        <option value="15">15 minutes</option>
        <option value="30">30 minutes</option>
        <option value="45">45 minutes</option>
        <option value="60">60 minutes</option>
        <option value="90">90 minutes</option>
        <option value="120">120 minutes</option>
      </select>

      <label>Interview Type</label>

      <select
        value={interviewForm.interviewType}
        onChange={(e) =>
          setInterviewForm({
            ...interviewForm,
            interviewType: e.target.value,
            meetingLink: "",
            location: "",
          })
        }
      >
        <option value="Online">Online</option>
        <option value="On-site">On-site</option>
      </select>

      {interviewForm.interviewType === "Online" && (
        <>
          <label>Meeting Link</label>

          <input
            type="url"
            placeholder="https://meet.google.com/..."
            value={interviewForm.meetingLink}
            onChange={(e) =>
              setInterviewForm({
                ...interviewForm,
                meetingLink: e.target.value,
              })
            }
            required
          />
        </>
      )}

      {interviewForm.interviewType === "On-site" && (
        <>
          <label>Interview Location</label>

          <input
            type="text"
            placeholder="Enter office address"
            value={interviewForm.location}
            onChange={(e) =>
              setInterviewForm({
                ...interviewForm,
                location: e.target.value,
              })
            }
            required
          />
        </>
      )}

      <label>Instructions (Optional)</label>

      <textarea
        rows={4}
        maxLength={2000}
        placeholder="Share any preparation instructions..."
        value={interviewForm.instructions}
        onChange={(e) =>
          setInterviewForm({
            ...interviewForm,
            instructions: e.target.value,
          })
        }
      />

      <button
        type="submit"
        className="schedule-interview-submit"
        disabled={schedulingInterview}
      >
        {schedulingInterview
          ? "Scheduling..."
          : "Send Interview Invitation"}
      </button>
    </form>
  )}
</div>

              <div className="application-detail-item full">
                <span>Cover Letter</span>
                <p>
                  {selectedApplication.coverLetter ||
                    "No cover letter submitted."}
                </p>
              </div>


{/* Candidate's Public Recommendations */}


{/* Candidate's Public Recommendations */}

{selectedApplication?.candidateRecommendations?.some(
  (recommendation) =>
    recommendation.status === "Approved" &&
    recommendation.isPublic === true &&
    recommendation.workConfirmed === true
) && (
  <div className="application-detail-item full candidate-public-recommendations">
    <span>Candidate Recommendations</span>

    <p className="feedback-description">
      Professional recommendations approved by this candidate
      and made public on their profile.
    </p>

    <div className="public-recommendations-list">
      {selectedApplication.candidateRecommendations
        .filter(
          (recommendation) =>
            recommendation.status === "Approved" &&
            recommendation.isPublic === true &&
            recommendation.workConfirmed === true
        )
        .map((recommendation) => (
          <article
            className="public-recommendation-card"
            key={recommendation._id}
          >
            <div className="public-recommendation-header">
              <div>
                <h3>
                  {recommendation.company?.brandName ||
                    recommendation.company?.legalName ||
                    "Previous Company"}
                </h3>

                <span>
                  {recommendation.relationship ||
                    "Professional Relationship"}
                </span>
              </div>

              <span className="public-recommendation-badge">
                Approved
              </span>
            </div>

            <p className="public-recommendation-message">
              {recommendation.message}
            </p>

            <div className="public-recommendation-date">
              Recommended on {formatDate(recommendation.createdAt)}
            </div>
          </article>
        ))}
    </div>
  </div>
)}


          

              {/* Application Status */}
              <div className="application-detail-item full">
                <span>Application Status</span>

                <select
                  value={selectedApplication.status || "Pending"}
                  disabled={updatingId === selectedApplication._id}
                  onChange={(e) =>
                    handleStatusChange(
                      selectedApplication._id,
                      e.target.value
                    )
                  }
                  className="application-status-select"
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                {updatingId === selectedApplication._id && (
                  <small>Updating status...</small>
                )}
              </div>

              {/* Application Feedback */}
              <div className="application-detail-item full application-feedback-section">
                <span>Application Feedback</span>

                <p className="feedback-description">
                  Share professional feedback with this candidate.
                  This feedback is private to this application and its candidate.
                </p>

                <textarea
                  value={feedbackMessage}
                  onChange={(e) => {
                    setFeedbackMessage(e.target.value);
                    setFeedbackError("");
                  }}
                  placeholder="Write feedback for this candidate..."
                  maxLength={2000}
                  rows={5}
                  disabled={feedbackUpdating}
                  className="application-feedback-textarea"
                />

                <div className="feedback-character-count">
                  {feedbackMessage.length}/2000 characters
                </div>

                {feedbackError && (
                  <p className="feedback-error">{feedbackError}</p>
                )}

                {selectedApplication.feedback?.updatedAt && (
                  <p className="feedback-last-updated">
                    Last updated: {formatDate(selectedApplication.feedback.updatedAt)}
                  </p>
                )}

                <button
                  type="button"
                  className="feedback-save-btn"
                  onClick={handleFeedbackSubmit}
                  disabled={feedbackUpdating || !feedbackMessage.trim()}
                >
                  {feedbackUpdating
                    ? "Saving Feedback..."
                    : selectedApplication.feedback?.message
                      ? "Update Feedback"
                      : "Save Feedback"}
                </button>
              </div>

        {/* Professional Recommendation */}
{selectedApplication.status === "Hired" && (
  <div className="application-detail-item full recommendation-section">

    <span>Professional Recommendation</span>

    <p className="feedback-description">
      Recommend this candidate based on your actual professional
      working experience with them.
    </p>

    {recommendationSubmitted ? (
      <div className="recommendation-success">
        <strong>Recommendation Submitted</strong>

        <p>
          Your recommendation is now pending candidate approval.
          It will only appear on their public profile if they approve it.
        </p>
      </div>
    ) : (
      <>
        <label className="recommendation-field-label">
          Professional Relationship
        </label>

        <select
          value={recommendationRelationship}
          onChange={(e) =>
            setRecommendationRelationship(e.target.value)
          }
          className="application-status-select"
          disabled={recommendationLoading}
        >
          <option value="Employer">Employer</option>
          <option value="Direct Manager">Direct Manager</option>
          <option value="Team Lead">Team Lead</option>
          <option value="Project Supervisor">Project Supervisor</option>
          <option value="Colleague">Colleague</option>
          <option value="Other">Other</option>
        </select>

        <label className="recommendation-field-label">
          Recommendation Message
        </label>

        <textarea
          value={recommendationMessage}
          onChange={(e) => {
            setRecommendationMessage(e.target.value);
            setRecommendationError("");
          }}
          placeholder="Write a professional recommendation based on your working experience..."
          maxLength={2000}
          rows={6}
          disabled={recommendationLoading}
          className="application-feedback-textarea"
        />

        <div className="feedback-character-count">
          {recommendationMessage.length}/2000 characters
        </div>

        <label className="recommendation-confirmation">
          <input
            type="checkbox"
            checked={workConfirmed}
            onChange={(e) => {
              setWorkConfirmed(e.target.checked);
              setRecommendationError("");
            }}
            disabled={recommendationLoading}
          />

          <span>
            I confirm that this candidate actually worked with our company.
          </span>
        </label>

        {recommendationError && (
          <p className="feedback-error">
            {recommendationError}
          </p>
        )}

        <button
          type="button"
          className="feedback-save-btn"
          onClick={handleRecommendationSubmit}
          disabled={
            recommendationLoading ||
            recommendationMessage.trim().length < 30 ||
            !workConfirmed
          }
        >
          {recommendationLoading
            ? "Submitting Recommendation..."
            : "Submit Recommendation"}
        </button>
      </>
    )}
  </div>
)}

              </div>

          

            <div className="application-modal-footer">
              <button
                onClick={() => setSelectedApplication(null)}
              >
                Close
              </button>
            </div>
            </div>

            
        </div>
      )}

      {selectedShortlistReview && (
  <div
    className="application-modal-overlay"
    onClick={() => setSelectedShortlistReview(null)}
  >
    <div
      className="application-modal"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="application-modal-header">
        <div>
          <p>HHS ADMIN</p>
          <h2>Shortlist Request Review</h2>
        </div>

        <button
          type="button"
          className="application-modal-close"
          onClick={() => setSelectedShortlistReview(null)}
        >
          ×
        </button>
      </div>

      <div className="application-modal-body">
        <div className="application-detail-item">
          <span>Request Status</span>
          <strong>
            {selectedShortlistReview.status}
          </strong>
        </div>

        <div className="application-detail-item">
          <span>Reviewed By</span>
          <strong>
            {selectedShortlistReview.adminResponse?.reviewedBy?.name ||
              "Not reviewed yet"}
          </strong>
        </div>

        <div className="application-detail-item">
          <span>Review Date</span>
          <strong>
            {selectedShortlistReview.adminResponse?.reviewedAt
              ? new Date(
                  selectedShortlistReview.adminResponse.reviewedAt
                ).toLocaleString()
              : "Not available"}
          </strong>
        </div>

        <div className="application-detail-item full">
          <span>Admin Response</span>
          <p>
            {selectedShortlistReview.adminResponse?.message ||
              "No message provided by HHS Admin."}
          </p>
        </div>
      </div>

      <div className="application-modal-footer">
        <button
          type="button"
          onClick={() => setSelectedShortlistReview(null)}
        >
          Close
        </button>
      </div>
    </div>
  </div>
)}

    </div>
  );
}

export default CompanyApplicationsPage;
