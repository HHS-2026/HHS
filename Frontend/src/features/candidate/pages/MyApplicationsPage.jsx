
import { useEffect, useState } from "react";

import { getMyApplications } from "../services/candidateApplicationService";
import {
  getMyInterviews,
  respondToInterview,
} from "../services/candidateInterviewService";

import "../styles/myApplications.css";

const MyApplicationsPage = () => {
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [rescheduleForms, setRescheduleForms] = useState({});
  const [openRescheduleId, setOpenRescheduleId] = useState(null);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError("");

      const [applicationResponse, interviewResponse] =
        await Promise.all([
          getMyApplications(),
          getMyInterviews(),
        ]);

      setApplications(
        applicationResponse.data?.applications || []
      );

      setInterviews(
        interviewResponse.data?.interviews || []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load your applications."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleTimeString("en-PK", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getStatusClass = (status) => {
    return (status || "Pending")
      .toLowerCase()
      .replace(/\s+/g, "-");
  };

  const getApplicationInterviews = (applicationId) => {
    return interviews.filter((interview) => {
      const interviewApplicationId =
        interview.application?._id || interview.application;

      return String(interviewApplicationId) === String(applicationId);
    });
  };

  const handleInterviewResponse = async (
    interviewId,
    action,
    extraData = {}
  ) => {
    try {
      setSubmitting(true);
      setActionError("");
      setActionSuccess("");

      await respondToInterview(interviewId, {
        action,
        message: extraData.message || "",
        ...extraData,
      });

      setOpenRescheduleId(null);

      setActionSuccess(
        action === "Accept"
          ? "Interview invitation accepted successfully."
          : action === "Decline"
          ? "Interview invitation declined."
          : "Reschedule request submitted successfully."
      );

      await fetchApplications();
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          err.message ||
          "Unable to submit your response."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const updateRescheduleForm = (interviewId, field, value) => {
    setRescheduleForms((prev) => ({
      ...prev,
      [interviewId]: {
        ...prev[interviewId],
        [field]: value,
      },
    }));
  };

  const submitRescheduleRequest = async (interviewId) => {
    const form = rescheduleForms[interviewId] || {};

    if (!form.requestedDate) {
      setActionError("Please select your preferred date and time.");
      return;
    }

    await handleInterviewResponse(
      interviewId,
      "Request Reschedule",
      {
        requestedDate: new Date(form.requestedDate).toISOString(),
        message: form.message || "",
      }
    );
  };

  return (
    <div className="my-applications-page">
      <div className="my-applications-heading">
        <div>
          <span className="candidate-page-eyebrow">
            APPLICATION TRACKER
          </span>

          <h1>My Applications</h1>

          <p>
            Track your submitted job applications, company feedback
            and interview invitations.
          </p>
        </div>

        <div className="applications-count">
          <strong>{applications.length}</strong>
          <span>Total Applications</span>
        </div>
      </div>

      {actionError && (
        <div className="interview-action-message error">
          {actionError}
          <button
            type="button"
            onClick={() => setActionError("")}
          >
            ×
          </button>
        </div>
      )}

      {actionSuccess && (
        <div className="interview-action-message success">
          {actionSuccess}
          <button
            type="button"
            onClick={() => setActionSuccess("")}
          >
            ×
          </button>
        </div>
      )}

      {loading ? (
        <div className="applications-state">
          Loading your applications...
        </div>
      ) : error ? (
        <div className="applications-state applications-error">
          <p>{error}</p>

          <button onClick={fetchApplications} type="button">
            Try Again
          </button>
        </div>
      ) : applications.length === 0 ? (
        <div className="applications-state">
          <h3>No applications yet</h3>
          <p>Jobs you apply for will appear here.</p>
        </div>
      ) : (
        <div className="my-applications-list">
          {applications.map((application) => {
            const job = application.job || {};
            const company = application.company || {};
            const feedback = application.feedback || {};

            const companyName =
              company.brandName ||
              company.legalName ||
              "Company";

            const applicationInterviews =
              getApplicationInterviews(application._id);

            return (
              <article
                className="my-application-card"
                key={application._id}
              >
                <div className="my-application-top">
                  <div>
                    <h2>
                      {job.title || "Job no longer available"}
                    </h2>

                    <p className="my-application-company">
                      {companyName}
                    </p>
                  </div>

                  <span
                    className={`application-status ${getStatusClass(
                      application.status
                    )}`}
                  >
                    {application.status || "Pending"}
                  </span>
                </div>

                <div className="my-application-meta">
                  <div>
                    <span>Employment Type</span>
                    <strong>
                      {job.employmentType || "Not specified"}
                    </strong>
                  </div>

                  <div>
                    <span>Work Mode</span>
                    <strong>
                      {job.workMode || "Not specified"}
                    </strong>
                  </div>

                  <div>
                    <span>Applied On</span>
                    <strong>
                      {formatDate(application.createdAt)}
                    </strong>
                  </div>

                  <div>
                    <span>Last Status Update</span>
                    <strong>
                      {formatDate(application.statusUpdatedAt)}
                    </strong>
                  </div>
                </div>

                <div className="company-feedback">
                  <h3>Company Feedback</h3>

                  {feedback.message ? (
                    <div className="company-feedback-content">
                      <p>{feedback.message}</p>

                      {feedback.updatedAt && (
                        <span>
                          Updated on {formatDate(feedback.updatedAt)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="no-feedback">
                      The company has not shared feedback yet.
                    </p>
                  )}
                </div>

                {/* Interview invitations */}
                <div className="application-interviews">
                  <div className="interview-section-heading">
                    <div>
                      <span className="candidate-page-eyebrow">
                        INTERVIEW UPDATES
                      </span>
                      <h3>Interview Invitations</h3>
                    </div>

                    <span className="interview-count">
                      {applicationInterviews.length}
                    </span>
                  </div>

                  {applicationInterviews.length === 0 ? (
                    <p className="no-interviews">
                      No interview invitation received yet.
                    </p>
                  ) : (
                    applicationInterviews.map((interview) => {
                      const isScheduled =
                        interview.status === "Scheduled";

                      const isRescheduleOpen =
                        openRescheduleId === interview._id;

                      const form =
                        rescheduleForms[interview._id] || {};

                      return (
                        <div
                          className="interview-card"
                          key={interview._id}
                        >
                          <div className="interview-card-header">
                            <div>
                              <h4>Interview Invitation</h4>
                              <p>{companyName}</p>
                            </div>

                            <span
                              className={`interview-status ${getStatusClass(
                                interview.status
                              )}`}
                            >
                              {interview.status}
                            </span>
                          </div>

                          <div className="interview-meta">
                            <div>
                              <span>Date</span>
                              <strong>
                                {formatDate(interview.scheduledAt)}
                              </strong>
                            </div>

                            <div>
                              <span>Time</span>
                              <strong>
                                {formatTime(interview.scheduledAt)}
                              </strong>
                            </div>

                            <div>
                              <span>Duration</span>
                              <strong>
                                {interview.duration} minutes
                              </strong>
                            </div>

                            <div>
                              <span>Type</span>
                              <strong>
                                {interview.interviewType}
                              </strong>
                            </div>
                          </div>

                          {interview.interviewType === "Online" &&
                            interview.meetingLink && (
                              <div className="interview-detail">
                                <span>Meeting Link</span>
                                <a
                                  href={interview.meetingLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  Open Meeting Link
                                </a>
                              </div>
                            )}

                          {interview.interviewType === "On-site" &&
                            interview.location && (
                              <div className="interview-detail">
                                <span>Interview Location</span>
                                <strong>{interview.location}</strong>
                              </div>
                            )}

                          {interview.instructions && (
                            <div className="interview-detail">
                              <span>Company Instructions</span>
                              <p>{interview.instructions}</p>
                            </div>
                          )}

                          {interview.candidateResponse?.message && (
                            <div className="interview-detail">
                              <span>Your Response</span>
                              <p>
                                {interview.candidateResponse.message}
                              </p>
                            </div>
                          )}

                          {interview.status === "Reschedule Requested" &&
                            interview.requestedDate && (
                              <div className="interview-detail">
                                <span>Requested New Date</span>
                                <strong>
                                  {formatDate(interview.requestedDate)} at{" "}
                                  {formatTime(interview.requestedDate)}
                                </strong>
                                <p>
                                  Waiting for company approval.
                                </p>
                              </div>
                            )}

                          {isScheduled && (
                            <div className="interview-actions">
                              <button
                                type="button"
                                className="interview-accept-btn"
                                disabled={submitting}
                                onClick={() =>
                                  handleInterviewResponse(
                                    interview._id,
                                    "Accept"
                                  )
                                }
                              >
                                Accept Invitation
                              </button>

                              <button
                                type="button"
                                className="interview-decline-btn"
                                disabled={submitting}
                                onClick={() =>
                                  handleInterviewResponse(
                                    interview._id,
                                    "Decline"
                                  )
                                }
                              >
                                Decline
                              </button>

                              <button
                                type="button"
                                className="interview-reschedule-btn"
                                disabled={submitting}
                                onClick={() =>
                                  setOpenRescheduleId(
                                    isRescheduleOpen
                                      ? null
                                      : interview._id
                                  )
                                }
                              >
                                Request Reschedule
                              </button>
                            </div>
                          )}

                          {isRescheduleOpen && isScheduled && (
                            <div className="reschedule-form">
                              <h4>Request a New Interview Date</h4>

                              <label>
                                Preferred Date and Time
                                <input
                                  type="datetime-local"
                                  value={form.requestedDate || ""}
                                  min={new Date(
                                    Date.now() -
                                      new Date().getTimezoneOffset() *
                                        60000
                                  )
                                    .toISOString()
                                    .slice(0, 16)}
                                  onChange={(e) =>
                                    updateRescheduleForm(
                                      interview._id,
                                      "requestedDate",
                                      e.target.value
                                    )
                                  }
                                />
                              </label>

                              <label>
                                Message (Optional)
                                <textarea
                                  rows="3"
                                  maxLength="1000"
                                  value={form.message || ""}
                                  placeholder="Explain your preferred timing..."
                                  onChange={(e) =>
                                    updateRescheduleForm(
                                      interview._id,
                                      "message",
                                      e.target.value
                                    )
                                  }
                                />
                              </label>

                              <div className="interview-actions">
                                <button
                                  type="button"
                                  className="interview-accept-btn"
                                  disabled={submitting}
                                  onClick={() =>
                                    submitRescheduleRequest(
                                      interview._id
                                    )
                                  }
                                >
                                  {submitting
                                    ? "Submitting..."
                                    : "Submit Request"}
                                </button>

                                <button
                                  type="button"
                                  className="interview-decline-btn"
                                  disabled={submitting}
                                  onClick={() =>
                                    setOpenRescheduleId(null)
                                  }
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyApplicationsPage;
