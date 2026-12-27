import { useCallback, useEffect, useMemo, useState } from "react";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import {
  getSubmittedProjectsForFeedback,
  addProjectSubmissionFeedback,
} from "../services/adminService";

import "./AdminProjectFeedbackPage.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const resolveFileUrl = (url = "") =>
  /^https?:\/\//i.test(url) ? url : `${API_BASE_URL}${url}`;

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatFileSize = (bytes) => {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const getTimelinessBadge = (submittedAt, deadline) => {
  if (!submittedAt || !deadline) return null;
  const submittedMs = new Date(submittedAt).getTime();
  const deadlineMs = new Date(deadline).getTime();
  if (Number.isNaN(submittedMs) || Number.isNaN(deadlineMs)) return null;

  return submittedMs <= deadlineMs
    ? { label: "On Time", className: "on-time" }
    : { label: "Late", className: "late" };
};

function AdminProjectFeedbackPage() {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [selectedItem, setSelectedItem] = useState(null);
  const [commentInput, setCommentInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");
  const [modalSuccess, setModalSuccess] = useState("");

  const fetchSubmissions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await getSubmittedProjectsForFeedback();
      setSubmissions(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      setError(err.message || "Unable to load submitted projects.");
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadInitialSubmissions = async () => {
      try {
        const response = await getSubmittedProjectsForFeedback();
        if (!isMounted) return;
        setSubmissions(Array.isArray(response?.data) ? response.data : []);
        setError("");
      } catch (err) {
        if (!isMounted) return;
        setError(err.message || "Unable to load submitted projects.");
        setSubmissions([]);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadInitialSubmissions();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedItem) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) {
        setSelectedItem(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedItem, submitting]);

  const stats = useMemo(() => {
    const total = submissions.length;
    const withFeedback = submissions.filter((item) =>
      Boolean(item.submission?.feedback?.comment)
    ).length;
    const pending = total - withFeedback;
    return { total, withFeedback, pending };
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return submissions.filter((item) => {
      const hasFeedback = Boolean(item.submission?.feedback?.comment);
      if (statusFilter === "Reviewed" && !hasFeedback) return false;
      if (statusFilter === "Pending" && hasFeedback) return false;

      if (!query) return true;
      return (
        item.projectName.toLowerCase().includes(query) ||
        item.candidateName.toLowerCase().includes(query) ||
        item.candidateEmail.toLowerCase().includes(query) ||
        item.projectType.toLowerCase().includes(query)
      );
    });
  }, [submissions, search, statusFilter]);

  const openFeedbackModal = (item) => {
    setSelectedItem(item);
    setCommentInput(item.submission?.feedback?.comment || "");
    setModalError("");
    setModalSuccess("");
  };

  const handleSaveFeedback = async (event) => {
    event.preventDefault();
    if (!selectedItem || submitting) return;

    const trimmed = commentInput.trim();
    if (!trimmed) {
      setModalError("Please enter feedback.");
      return;
    }

    try {
      setSubmitting(true);
      setModalError("");
      setModalSuccess("");

      const response = await addProjectSubmissionFeedback(
        selectedItem.candidateId,
        selectedItem.projectId,
        trimmed
      );

      const updatedFeedback = response?.data?.feedback || null;

      setSubmissions((prev) =>
        prev.map((item) =>
          item.candidateId === selectedItem.candidateId &&
          item.projectId === selectedItem.projectId
            ? {
                ...item,
                submission: {
                  ...item.submission,
                  feedback: updatedFeedback,
                },
              }
            : item
        )
      );

      setSelectedItem((prev) =>
        prev
          ? {
              ...prev,
              submission: {
                ...prev.submission,
                feedback: updatedFeedback,
              },
            }
          : prev
      );

      setModalSuccess(response?.message || "Feedback saved successfully.");
    } catch (err) {
      setModalError(err.message || "Unable to save feedback.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-layout">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        <div className="admin-dashboard admin-project-feedback-page">
          <div className="admin-page-heading">
            <div>
              <p>ADMINISTRATION</p>
              <h1>Project Feedback</h1>
              <span>
                Review candidate-submitted projects and manage project feedback.
              </span>
            </div>
          </div>

          {/* Stats */}
          <div className="admin-stats-grid">
            <div className="admin-stat-card">
              <p>Submitted Projects</p>
              <h2>{stats.total}</h2>
              <span>Total candidate project submissions</span>
            </div>

            <div className="admin-stat-card">
              <p>Pending Feedback</p>
              <h2>{stats.pending}</h2>
              <span>Submissions awaiting review</span>
            </div>

            <div className="admin-stat-card">
              <p>Feedback Given</p>
              <h2>{stats.withFeedback}</h2>
              <span>Reviewed submissions</span>
            </div>
          </div>

          {/* Filters */}
          <div className="admin-pf-toolbar">
            <input
              type="text"
              className="admin-pf-search"
              placeholder="Search by project, candidate name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <div className="admin-pf-filters">
              {["All", "Pending", "Reviewed"].map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`admin-pf-filter-btn ${
                    statusFilter === status ? "active" : ""
                  }`}
                  onClick={() => setStatusFilter(status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {/* Submitted Projects List */}
          {loading ? (
            <div className="admin-pf-empty">
              <h3>Loading submitted projects...</h3>
              <p>Please wait while we fetch candidate submissions.</p>
            </div>
          ) : error ? (
            <div className="admin-pf-empty">
              <h3>Unable to load submitted projects</h3>
              <p>{error}</p>
              <button
                type="button"
                className="admin-pf-retry-btn"
                onClick={fetchSubmissions}
              >
                Try Again
              </button>
            </div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="admin-pf-empty">
              <h3>No submitted projects found</h3>
              <p>
                {submissions.length === 0
                  ? "Candidates have not submitted any assigned projects yet."
                  : "No submissions match your current search or filter."}
              </p>
            </div>
          ) : (
            <div className="admin-pf-list">
              {filteredSubmissions.map((item) => {
                const existingFeedback = item.submission?.feedback;
                const hasFeedback = Boolean(existingFeedback?.comment);
                const timeliness = getTimelinessBadge(
                  item.submission?.submittedAt,
                  item.deadline
                );

                return (
                  <article
                    className="admin-pf-card"
                    key={`${item.candidateId}-${item.projectId}`}
                  >
                    <div className="admin-pf-card-main">
                      <div className="admin-pf-card-top">
                        <h3>{item.projectName}</h3>
                        <div className="admin-pf-badges">
                          {item.projectLevel && (
                            <span className="admin-pf-badge level">
                              {item.projectLevel}
                            </span>
                          )}
                          {item.projectType && (
                            <span className="admin-pf-badge type">
                              {item.projectType}
                            </span>
                          )}
                          {timeliness && (
                            <span
                              className={`admin-pf-badge ${timeliness.className}`}
                            >
                              {timeliness.label}
                            </span>
                          )}
                          <span
                            className={`admin-pf-badge ${
                              hasFeedback ? "reviewed" : "pending"
                            }`}
                          >
                            {hasFeedback ? "Feedback Given" : "Pending Feedback"}
                          </span>
                        </div>
                      </div>

                      <div className="admin-pf-meta">
                        <span>
                          Candidate: <strong>{item.candidateName}</strong> (
                          {item.candidateEmail})
                        </span>
                        <span>
                          Submitted:{" "}
                          {formatDateTime(item.submission?.submittedAt)}
                        </span>
                        {item.deadline && (
                          <span>Deadline: {formatDateTime(item.deadline)}</span>
                        )}
                      </div>

                      <div className="admin-pf-artifacts">
                        {item.submission?.link && (
                          <a
                            href={item.submission.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="admin-pf-artifact-link"
                          >
                            Project Link ↗
                          </a>
                        )}
                        {item.submission?.zipFile?.url && (
                          <a
                            href={resolveFileUrl(item.submission.zipFile.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            download={item.submission.zipFile.originalName}
                            className="admin-pf-artifact-chip"
                          >
                            📦 {item.submission.zipFile.originalName}
                          </a>
                        )}
                        {item.submission?.images?.length > 0 && (
                          <span className="admin-pf-artifact-chip">
                            🖼 {item.submission.images.length}{" "}
                            {item.submission.images.length === 1
                              ? "Image"
                              : "Images"}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="admin-pf-card-actions">
                      <button
                        type="button"
                        className="admin-pf-feedback-btn"
                        onClick={() => openFeedbackModal(item)}
                      >
                        {hasFeedback ? "Update Feedback" : "Feedback"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Feedback Modal */}
      {selectedItem && (
        <div
          className="admin-pf-modal-backdrop"
          onClick={() => !submitting && setSelectedItem(null)}
        >
          <div
            className="admin-pf-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-pf-modal-header">
              <div>
                <p>PROJECT SUBMISSION FEEDBACK</p>
                <h2>{selectedItem.projectName}</h2>
                <span>
                  {selectedItem.candidateName} ({selectedItem.candidateEmail}) ·
                  Submitted{" "}
                  {formatDateTime(selectedItem.submission?.submittedAt)}
                  {selectedItem.deadline &&
                    ` · Deadline: ${formatDateTime(selectedItem.deadline)}`}
                </span>
                {(() => {
                  const modalTimeliness = getTimelinessBadge(
                    selectedItem.submission?.submittedAt,
                    selectedItem.deadline
                  );
                  return (
                    modalTimeliness && (
                      <div style={{ marginTop: "8px" }}>
                        <span
                          className={`admin-pf-badge ${modalTimeliness.className}`}
                        >
                          {modalTimeliness.label}
                        </span>
                      </div>
                    )
                  );
                })()}
              </div>

              <button
                type="button"
                className="admin-pf-modal-close"
                disabled={submitting}
                onClick={() => setSelectedItem(null)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <div className="admin-pf-modal-body">
              {/* Submitted Resources */}
              <div className="admin-pf-submission-box">
                <h4>Submitted Files & Links</h4>

                {selectedItem.submission?.link && (
                  <div className="admin-pf-sub-row">
                    <span>Project Link:</span>
                    <a
                      href={selectedItem.submission.link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {selectedItem.submission.link}
                    </a>
                  </div>
                )}

                {selectedItem.submission?.zipFile?.url && (
                  <div className="admin-pf-sub-row">
                    <span>Source Code ZIP:</span>
                    <a
                      href={resolveFileUrl(selectedItem.submission.zipFile.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={selectedItem.submission.zipFile.originalName}
                    >
                      ⬇ {selectedItem.submission.zipFile.originalName}{" "}
                      {selectedItem.submission.zipFile.size > 0 &&
                        `(${formatFileSize(
                          selectedItem.submission.zipFile.size
                        )})`}
                    </a>
                  </div>
                )}

                {selectedItem.submission?.images?.length > 0 && (
                  <div className="admin-pf-sub-images">
                    {selectedItem.submission.images.map((img, idx) => (
                      <a
                        key={img.filename || idx}
                        href={resolveFileUrl(img.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={img.originalName}
                      >
                        <img
                          src={resolveFileUrl(img.url)}
                          alt={img.originalName || `Submission ${idx + 1}`}
                        />
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Feedback Form */}
              <form
                id="admin-project-feedback-form"
                className="admin-pf-form"
                onSubmit={handleSaveFeedback}
              >
                <label htmlFor="admin-feedback-textarea">
                  {selectedItem.submission?.feedback?.comment
                    ? "Update Feedback"
                    : "Add Feedback"}
                </label>
                <textarea
                  id="admin-feedback-textarea"
                  rows={5}
                  placeholder="Write detailed feedback for this project submission..."
                  value={commentInput}
                  onChange={(e) => {
                    setCommentInput(e.target.value);
                    setModalError("");
                    setModalSuccess("");
                  }}
                  disabled={submitting}
                />

                {modalError && (
                  <div className="admin-pf-alert is-error">{modalError}</div>
                )}
                {modalSuccess && (
                  <div className="admin-pf-alert is-success">
                    {modalSuccess}
                  </div>
                )}

                <div className="admin-pf-form-actions">
                  <button
                    type="submit"
                    className="admin-pf-submit-btn"
                    disabled={submitting}
                  >
                    {submitting
                      ? "Saving..."
                      : selectedItem.submission?.feedback?.comment
                        ? "Update Feedback"
                        : "Save Feedback"}
                  </button>
                </div>
              </form>

              {/* Current Saved Feedback */}
              {selectedItem.submission?.feedback?.comment && (
                <div className="admin-pf-history">
                  <h4>Saved Feedback</h4>
                  <div className="admin-pf-history-item">
                    <div className="admin-pf-history-meta">
                      <strong>Admin</strong>
                      <span>
                        {formatDateTime(
                          selectedItem.submission.feedback.updatedAt
                        )}
                      </span>
                    </div>
                    <p>{selectedItem.submission.feedback.comment}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="admin-pf-modal-footer">
              <button
                type="button"
                className="admin-pf-close-btn"
                disabled={submitting}
                onClick={() => setSelectedItem(null)}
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

export default AdminProjectFeedbackPage;
