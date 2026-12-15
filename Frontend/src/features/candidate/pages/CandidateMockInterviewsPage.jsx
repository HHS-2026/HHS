
import { useEffect, useState } from "react";

import {
  createMockInterviewRequest,
  getMyMockInterviews,
  respondToMockInterview,
} from "../services/candidateMockInterviewService.js";

import "../styles/candidateMockInterviews.css";

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.response?.data?.error ||
  error.message ||
  "Something went wrong. Please try again.";

const getInterviewList = (response) => {
  const result =
    response?.data?.interviews ??
    response?.data?.data?.interviews ??
    response?.interviews ??
    response?.data?.data ??
    response?.data;

  return Array.isArray(result) ? result : [];
};

const CandidateMockInterviewsPage = () => {
  const [requestMessage, setRequestMessage] = useState("");
  const [showRequestForm, setShowRequestForm] = useState(false);

  const [interviews, setInterviews] = useState([]);

  const [loading, setLoading] = useState(true);
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [submittingInterviewId, setSubmittingInterviewId] = useState("");

  const [rescheduleInterviewId, setRescheduleInterviewId] = useState("");
  const [requestedDate, setRequestedDate] = useState("");
  const [responseMessage, setResponseMessage] = useState("");

  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const fetchInterviews = async () => {
    try {
      const response = await getMyMockInterviews();
      setInterviews(getInterviewList(response));
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInterviews();
  }, []);

  const formatDate = (date) => {
    if (!date) return "Not scheduled";

    return new Date(date).toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    if (!date) return "Not scheduled";

    return new Date(date).toLocaleTimeString("en-PK", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getStatusClass = (status) =>
    (status || "Pending").toLowerCase().replace(/\s+/g, "-");

  const handleRequestSubmit = async (e) => {
    e.preventDefault();

    if (!requestMessage.trim()) {
      setErrorMessage("Please enter a message before submitting.");
      return;
    }

    try {
      setRequestSubmitting(true);
      setErrorMessage("");
      setSuccessMessage("");

      const response = await createMockInterviewRequest({
        requestMessage: requestMessage.trim(),
      });

      setSuccessMessage(
        response?.message || "Mock interview request submitted successfully."
      );

      setRequestMessage("");
      setShowRequestForm(false);

      await fetchInterviews();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setRequestSubmitting(false);
    }
  };

  const handleInterviewResponse = async (interviewId, action) => {
    try {
      setSubmittingInterviewId(interviewId);
      setErrorMessage("");
      setSuccessMessage("");

      const response = await respondToMockInterview(interviewId, {
        action,
      });

      setSuccessMessage(
        response?.message || "Your response has been submitted successfully."
      );

      setRescheduleInterviewId("");
      setRequestedDate("");
      setResponseMessage("");

      await fetchInterviews();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSubmittingInterviewId("");
    }
  };

  const handleRescheduleSubmit = async (e, interviewId) => {
    e.preventDefault();

    if (!requestedDate) {
      setErrorMessage("Please select your preferred date and time.");
      return;
    }

    const selectedDate = new Date(requestedDate);

    if (
      Number.isNaN(selectedDate.getTime()) ||
      selectedDate <= new Date()
    ) {
      setErrorMessage("Please select a future date and time.");
      return;
    }

    try {
      setSubmittingInterviewId(interviewId);
      setErrorMessage("");
      setSuccessMessage("");

      const response = await respondToMockInterview(interviewId, {
        action: "reschedule",
        requestedDate: selectedDate.toISOString(),
        message: responseMessage.trim(),
      });

      setSuccessMessage(
        response?.message || "Reschedule request submitted successfully."
      );

      setRescheduleInterviewId("");
      setRequestedDate("");
      setResponseMessage("");

      await fetchInterviews();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSubmittingInterviewId("");
    }
  };

  const scheduledCount = interviews.filter((item) =>
    ["Scheduled", "Accepted"].includes(item.status)
  ).length;

  const completedCount = interviews.filter(
    (item) => item.status === "Completed"
  ).length;

  return (
    <div className="candidate-mock-page">
      {/* Page Heading */}
      <section className="candidate-mock-welcome">
        <div>
          <p className="candidate-eyebrow">CAREER DEVELOPMENT</p>
          <h2>Mock Interviews</h2>
          <p>
            Prepare for your next opportunity with professional
            mock interview sessions conducted by the HHS team.
          </p>
        </div>

        <button
          type="button"
          className="candidate-primary-btn"
          onClick={() => {
            setShowRequestForm((prev) => !prev);
            setErrorMessage("");
            setSuccessMessage("");
          }}
        >
          {showRequestForm ? "Close Form" : "+ Request Interview"}
        </button>
      </section>

      {/* Statistics */}
      <section className="candidate-stats-grid candidate-mock-stats">
        <div className="candidate-stat-card">
          <div className="candidate-stat-top">
            <span>Total Requests</span>
            <span className="candidate-stat-icon">▤</span>
          </div>
          <h3>{interviews.length}</h3>
          <p>All your interview requests</p>
        </div>

        <div className="candidate-stat-card">
          <div className="candidate-stat-top">
            <span>Scheduled</span>
            <span className="candidate-stat-icon">◷</span>
          </div>
          <h3>{scheduledCount}</h3>
          <p>Upcoming interview sessions</p>
        </div>

        <div className="candidate-stat-card">
          <div className="candidate-stat-top">
            <span>Completed</span>
            <span className="candidate-stat-icon">✓</span>
          </div>
          <h3>{completedCount}</h3>
          <p>Completed sessions</p>
        </div>
      </section>

      {/* Messages */}
      {successMessage && (
        <div className="candidate-mock-message success">
          {successMessage}
          <button
            type="button"
            onClick={() => setSuccessMessage("")}
          >
            ×
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="candidate-mock-message error">
          {errorMessage}
          <button
            type="button"
            onClick={() => setErrorMessage("")}
          >
            ×
          </button>
        </div>
      )}

      {/* Request Form */}
      {showRequestForm && (
        <section className="candidate-panel candidate-mock-request-panel">
          <div className="candidate-panel-heading">
            <div>
              <h3>Request a Mock Interview</h3>
              <p>
                Tell our team what kind of interview preparation
                you need.
              </p>
            </div>
          </div>

          <form onSubmit={handleRequestSubmit}>
            <label htmlFor="mockRequestMessage">
              Your Message
            </label>

            <textarea
              id="mockRequestMessage"
              rows="5"
              maxLength={1000}
              value={requestMessage}
              onChange={(e) => setRequestMessage(e.target.value)}
              placeholder="Describe your target role, interview goals or areas you want to practice..."
              disabled={requestSubmitting}
            />

            <div className="candidate-mock-form-footer">
              <span>{requestMessage.length}/1000 characters</span>

              <button
                type="submit"
                className="candidate-primary-btn"
                disabled={requestSubmitting}
              >
                {requestSubmitting ? "Submitting..." : "Submit Request"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Interview History */}
      <section className="candidate-panel candidate-mock-history">
        <div className="candidate-panel-heading">
          <div>
            <h3>Interview History</h3>
            <p>Track your requests, schedules and feedback.</p>
          </div>

          <span className="candidate-mock-total">
            {interviews.length} Interviews
          </span>
        </div>

        {loading ? (
          <div className="candidate-mock-empty">
            <p>Loading your mock interviews...</p>
          </div>
        ) : interviews.length === 0 ? (
          <div className="candidate-mock-empty">
            <span>◷</span>
            <h3>No Mock Interviews Yet</h3>
            <p>
              Submit your first request to get started with
              interview preparation.
            </p>
            <button
              type="button"
              className="candidate-primary-btn"
              onClick={() => setShowRequestForm(true)}
            >
              Request Interview
            </button>
          </div>
        ) : (
          <div className="candidate-mock-list">
            {interviews.map((interview) => {
              const isSubmitting =
                submittingInterviewId === interview._id;

              return (
                <article
                  className="candidate-mock-card"
                  key={interview._id}
                >
                  <div className="candidate-mock-card-header">
                    <div>
                      <span className="candidate-eyebrow">
                        HHS MOCK INTERVIEW
                      </span>
                      <h3>Professional Interview Session</h3>
                    </div>

                    <span
                      className={`candidate-mock-status ${getStatusClass(
                        interview.status
                      )}`}
                    >
                      {interview.status}
                    </span>
                  </div>

                  {interview.scheduledAt && (
                    <div className="candidate-mock-meta">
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
                          {interview.duration
                            ? `${interview.duration} minutes`
                            : "Not specified"}
                        </strong>
                      </div>

                      <div>
                        <span>Interview Type</span>
                        <strong>
                          {interview.interviewType || "Not specified"}
                        </strong>
                      </div>
                    </div>
                  )}

                  {interview.status === "Pending" && (
                    <p className="candidate-mock-note">
                      Your request is waiting for admin review.
                    </p>
                  )}

                  {interview.status === "Scheduled" && (
                    <p className="candidate-mock-note">
                      Please review your schedule and respond to the invitation.
                    </p>
                  )}

                  {interview.status === "Accepted" && (
                    <p className="candidate-mock-note">
                      You have accepted this interview invitation.
                    </p>
                  )}

                  {interview.status === "Reschedule Requested" && (
                    <p className="candidate-mock-note">
                      Your reschedule request is awaiting admin review.
                    </p>
                  )}

                  {interview.meetingLink && (
                    <div className="candidate-mock-detail">
                      <span>Meeting Link</span>
                      <a
                        href={interview.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open Meeting
                      </a>
                    </div>
                  )}

                  {interview.location && (
                    <div className="candidate-mock-detail">
                      <span>Location</span>
                      <p>{interview.location}</p>
                    </div>
                  )}

                  {interview.instructions && (
                    <div className="candidate-mock-detail">
                      <span>Instructions</span>
                      <p>{interview.instructions}</p>
                    </div>
                  )}

                  {interview.status === "Scheduled" && (
                    <div className="candidate-mock-actions">
                      <button
                        type="button"
                        className="candidate-primary-btn"
                        disabled={isSubmitting}
                        onClick={() =>
                          handleInterviewResponse(interview._id, "accept")
                        }
                      >
                        {isSubmitting ? "Please wait..." : "Accept Invitation"}
                      </button>

                      <button
                        type="button"
                        className="candidate-mock-secondary-btn"
                        disabled={isSubmitting}
                        onClick={() =>
                          handleInterviewResponse(interview._id, "decline")
                        }
                      >
                        Decline
                      </button>

                      <button
                        type="button"
                        className="candidate-mock-secondary-btn"
                        disabled={isSubmitting}
                        onClick={() => {
                          setRescheduleInterviewId(interview._id);
                          setRequestedDate("");
                          setResponseMessage("");
                          setErrorMessage("");
                        }}
                      >
                        Request Reschedule
                      </button>
                    </div>
                  )}

                  {rescheduleInterviewId === interview._id && (
                    <form
                      className="candidate-mock-reschedule-form"
                      onSubmit={(e) =>
                        handleRescheduleSubmit(e, interview._id)
                      }
                    >
                      <label htmlFor={`requestedDate-${interview._id}`}>
                        Preferred Date & Time
                      </label>

                      <input
                        id={`requestedDate-${interview._id}`}
                        type="datetime-local"
                        value={requestedDate}
                        onChange={(e) => setRequestedDate(e.target.value)}
                        required
                        disabled={isSubmitting}
                      />

                      <label htmlFor={`responseMessage-${interview._id}`}>
                        Message (Optional)
                      </label>

                      <textarea
                        id={`responseMessage-${interview._id}`}
                        rows="3"
                        maxLength={1000}
                        value={responseMessage}
                        onChange={(e) => setResponseMessage(e.target.value)}
                        placeholder="Tell the team why you need to reschedule..."
                        disabled={isSubmitting}
                      />

                      <div className="candidate-mock-actions">
                        <button
                          type="submit"
                          className="candidate-primary-btn"
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? "Submitting..." : "Submit Reschedule"}
                        </button>

                        <button
                          type="button"
                          className="candidate-mock-secondary-btn"
                          disabled={isSubmitting}
                          onClick={() => {
                            setRescheduleInterviewId("");
                            setRequestedDate("");
                            setResponseMessage("");
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {interview.status === "Completed" && interview.feedback && (
                    <div className="candidate-mock-feedback">
                      <h4>Admin Feedback</h4>
                      <p>{interview.feedback.comment}</p>
                      {interview.feedback.rating != null && (
                        <strong>
                          Rating: {interview.feedback.rating}/5
                        </strong>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default CandidateMockInterviewsPage;
