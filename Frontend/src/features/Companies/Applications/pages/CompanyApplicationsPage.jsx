
import { useEffect, useState } from "react";
import {
  getReceivedApplications,
  updateApplicationStatus,
    updateApplicationFeedback,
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

  useEffect(() => {
    fetchApplications(1, statusFilter);
  }, [statusFilter]);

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
          onClick={() => fetchApplications(pagination.page)}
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

    </div>
  );
}

export default CompanyApplicationsPage;
