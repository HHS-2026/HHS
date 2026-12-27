import { useCallback, useEffect, useRef, useState } from "react";

import CandidateSectionPage from "../components/CandidateSectionPage";
import {
  getMyAssignedProjects,
  submitAssignedProject,
  updateAssignedProjectFeedbackVisibility,
} from "../services/candidateService";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const resolveFileUrl = (url = "") =>
  /^https?:\/\//i.test(url) ? url : `${API_BASE_URL}${url}`;

const MAX_IMAGES = 10;
const MAX_ZIP_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

const normalizeUrlInput = (value) => {
  const trimmed = (value || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (!/\s/.test(trimmed) && trimmed.includes(".")) {
    return `https://${trimmed}`;
  }
  return trimmed;
};

const formatFileSize = (bytes) => {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

function CompanyProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedProject, setSelectedProject] = useState(null);

  const [linkInput, setLinkInput] = useState("");
  const [zipFile, setZipFile] = useState(null);
  const [imageFiles, setImageFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");
  const [isEditingSubmission, setIsEditingSubmission] = useState(false);
  const [updatingFeedbackVisibility, setUpdatingFeedbackVisibility] =
    useState(false);

  const zipInputRef = useRef(null);
  const imagesInputRef = useRef(null);

  const fetchAssignedProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getMyAssignedProjects();
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load assigned projects.");
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssignedProjects();
  }, [fetchAssignedProjects]);

  const closeProjectModal = useCallback(() => {
    if (submitting) return;
    setSelectedProject(null);
    setSubmitError("");
    setSubmitSuccess("");
  }, [submitting]);

  useEffect(() => {
    if (!selectedProject) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeProjectModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedProject, closeProjectModal]);

  const openProjectModal = (project) => {
    setSelectedProject(project);
    setLinkInput(project.submission?.link || "");
    setZipFile(null);
    setImageFiles([]);
    setSubmitError("");
    setSubmitSuccess("");
    setIsEditingSubmission(!project.submission);
  };

  const handleZipChange = (event) => {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".zip")) {
      setSubmitError("Only .zip files are allowed for source code.");
      return;
    }

    if (file.size > MAX_ZIP_SIZE) {
      setSubmitError("Source code ZIP file must be 10MB or smaller.");
      return;
    }

    setSubmitError("");
    setZipFile(file);
  };

  const handleImagesChange = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = "";
    if (picked.length === 0) return;

    const allowedMimes = new Set(["image/jpeg", "image/png", "image/webp"]);
    const invalidFile = picked.find((f) => !allowedMimes.has(f.type));
    if (invalidFile) {
      setSubmitError("Only JPG, JPEG, PNG and WEBP images are allowed.");
      return;
    }

    const oversizedImage = picked.find((f) => f.size > MAX_IMAGE_SIZE);
    if (oversizedImage) {
      setSubmitError("Each image must be 5MB or smaller.");
      return;
    }

    setSubmitError("");
    setImageFiles((prev) => {
      const combined = [...prev, ...picked];
      if (combined.length > MAX_IMAGES) {
        setSubmitError(`You can upload up to ${MAX_IMAGES} images at a time.`);
        return combined.slice(0, MAX_IMAGES);
      }
      return combined;
    });
  };

  const removeImageFile = (indexToRemove) => {
    setImageFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setSubmitError("");
  };

  const hasAtLeastOneOption = Boolean(
    linkInput.trim() || zipFile || imageFiles.length > 0
  );

  const handleProjectSubmit = async (event) => {
    event.preventDefault();
    if (!selectedProject || submitting) return;

    setSubmitError("");
    setSubmitSuccess("");

    if (
      selectedProject.submission &&
      selectedProject.submission.canUpdate === false
    ) {
      setSubmitError(
        "Submission update window has expired (updates are only allowed within 24 hours of submission)."
      );
      setIsEditingSubmission(false);
      return;
    }

    if (!hasAtLeastOneOption) {
      setSubmitError(
        "Please provide at least one option: a project link, source code ZIP, or an image."
      );
      return;
    }

    if (zipFile && zipFile.size > MAX_ZIP_SIZE) {
      setSubmitError("Source code ZIP file must be 10MB or smaller.");
      return;
    }

    const normalizedLink = normalizeUrlInput(linkInput);
    if (normalizedLink) {
      try {
        const parsed = new URL(normalizedLink);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          throw new Error("Invalid protocol");
        }
      } catch {
        setSubmitError(
          "Please enter a valid HTTP or HTTPS URL (e.g. https://github.com/user/repo)."
        );
        return;
      }
    }

    try {
      setSubmitting(true);

      const response = await submitAssignedProject(selectedProject._id, {
        link: normalizedLink,
        zipFile,
        images: imageFiles,
      });

      const nextSubmission = response?.data?.submission || null;

      setProjects((prev) =>
        prev.map((item) =>
          item._id === selectedProject._id
            ? { ...item, submission: nextSubmission }
            : item
        )
      );

      setSelectedProject((prev) =>
        prev ? { ...prev, submission: nextSubmission } : prev
      );

      setLinkInput(nextSubmission?.link || "");
      setZipFile(null);
      setImageFiles([]);
      setIsEditingSubmission(false);
      setSubmitSuccess(response?.message || "Project submitted successfully!");
    } catch (err) {
      setSubmitError(err.message || "Unable to submit project.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFeedbackVisibility = async (decision) => {
    if (!selectedProject || updatingFeedbackVisibility) return;

    try {
      setUpdatingFeedbackVisibility(true);
      setSubmitError("");
      setSubmitSuccess("");

      const response = await updateAssignedProjectFeedbackVisibility(
        selectedProject._id,
        decision
      );

      const updatedFeedback = response?.feedback || null;

      setProjects((prev) =>
        prev.map((item) =>
          item._id === selectedProject._id
            ? {
                ...item,
                submission: item.submission
                  ? { ...item.submission, feedback: updatedFeedback }
                  : item.submission,
              }
            : item
        )
      );

      setSelectedProject((prev) =>
        prev
          ? {
              ...prev,
              submission: prev.submission
                ? { ...prev.submission, feedback: updatedFeedback }
                : prev.submission,
            }
          : prev
      );

      setSubmitSuccess(
        decision === "approved"
          ? "Feedback published on your public profile."
          : "Feedback declined and kept private."
      );
    } catch (err) {
      setSubmitError(err.message || "Unable to update feedback visibility.");
    } finally {
      setUpdatingFeedbackVisibility(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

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

  const getDeadlineStatus = (value) => {
    if (!value) return null;
    const target = new Date(value);
    if (Number.isNaN(target.getTime())) return null;

    const diffMs = target.getTime() - Date.now();
    if (diffMs <= 0) {
      return { label: "Late", state: "late" };
    }

    const totalMinutes = Math.ceil(diffMs / (1000 * 60));
    const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
    const totalDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (totalHours < 1) {
      return {
        label: `${totalMinutes} ${totalMinutes === 1 ? "min" : "mins"} left`,
        state: "soon",
      };
    }

    if (totalHours < 24) {
      return {
        label: `${totalHours} ${totalHours === 1 ? "hour" : "hours"} left`,
        state: "soon",
      };
    }

    return {
      label: `${totalDays} ${totalDays === 1 ? "day" : "days"} left`,
      state: totalDays <= 2 ? "soon" : "ok",
    };
  };

  return (
    <CandidateSectionPage
      title="Projects by Company"
      description="View projects assigned to you through HHS."
    >
      <div className="candidate-section-panel">
        <div className="candidate-section-panel-heading">
          <div>
            <h3>Assigned Projects</h3>
            <p>Your HHS-assigned projects will appear here.</p>
          </div>
          <span className="candidate-status-badge">
            {loading
              ? "Loading..."
              : `${projects.length} ${
                  projects.length === 1 ? "Project" : "Projects"
                }`}
          </span>
        </div>

        {loading ? (
          <div className="candidate-empty-state">
            <span className="candidate-empty-icon">▣</span>
            <h3>Loading assigned projects...</h3>
            <p>Please wait while we fetch your HHS-assigned projects.</p>
          </div>
        ) : error ? (
          <div className="candidate-empty-state">
            <span className="candidate-empty-icon">!</span>
            <h3>Unable to load projects</h3>
            <p>{error}</p>
            <button
              type="button"
              className="candidate-assigned-retry-btn"
              onClick={fetchAssignedProjects}
            >
              Try Again
            </button>
          </div>
        ) : projects.length === 0 ? (
          <div className="candidate-empty-state">
            <span className="candidate-empty-icon">▣</span>
            <h3>No assigned projects to display</h3>
            <p>
              When projects are assigned to your account, you will be able to
              view their details and progress here.
            </p>
          </div>
        ) : (
          <div className="candidate-hhs-projects-list">
            {projects.map((project) => {
              const deadlineStatus = getDeadlineStatus(project.deadline);
              const isLate = deadlineStatus?.state === "late";
              const isSubmitted = Boolean(project.submission);

              return (
                <article
                  className="candidate-hhs-project-card"
                  key={project._id}
                >
                  <div className="candidate-hhs-project-top">
                    <div className="candidate-hhs-project-heading">
                      <h4>{project.name}</h4>
                      <div className="candidate-hhs-project-dates">
                        <span>Assigned on {formatDate(project.assignedAt)}</span>
                        {project.deadline && (
                          <>
                            <span
                              className={`candidate-hhs-deadline ${
                                isLate ? "is-overdue" : ""
                              }`}
                            >
                              • Deadline: {formatDateTime(project.deadline)}
                            </span>
                            {deadlineStatus && (
                              <span
                                className={`candidate-hhs-remaining state-${deadlineStatus.state}`}
                              >
                                {deadlineStatus.label}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <div className="candidate-hhs-project-badges">
                      {isSubmitted && (
                        <span className="candidate-hhs-submitted-badge">
                          ✓ Submitted
                        </span>
                      )}
                      {project.submission?.feedback?.comment && (
                        <span className="candidate-hhs-feedback-badge">
                          Feedback
                        </span>
                      )}
                      {project.level && (
                        <span
                          className={`candidate-hhs-level level-${project.level.toLowerCase()}`}
                        >
                          {project.level}
                        </span>
                      )}
                      {project.type && (
                        <span className="candidate-hhs-type">
                          {project.type}
                        </span>
                      )}
                    </div>
                  </div>

                  {project.description && (
                    <p className="candidate-hhs-project-desc">
                      {project.description}
                    </p>
                  )}

                  <div className="candidate-hhs-project-footer">
                    <button
                      type="button"
                      className="candidate-hhs-view-btn"
                      onClick={() => openProjectModal(project)}
                    >
                      {isSubmitted ? "View Details" : "View & Submit"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Assigned Project Details & Submission Modal */}
      {selectedProject && (
        <div
          className="candidate-hhs-modal-backdrop"
          onClick={closeProjectModal}
        >
          <div
            className="candidate-hhs-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hhs-project-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="candidate-hhs-modal-header">
              <div>
                <p>HHS ASSIGNED PROJECT</p>
                <h2 id="hhs-project-modal-title">{selectedProject.name}</h2>
              </div>

              <button
                type="button"
                className="candidate-hhs-modal-close"
                aria-label="Close modal"
                disabled={submitting}
                onClick={closeProjectModal}
              >
                ×
              </button>
            </div>

            <div className="candidate-hhs-modal-meta">
              {selectedProject.level && (
                <span
                  className={`candidate-hhs-level level-${selectedProject.level.toLowerCase()}`}
                >
                  {selectedProject.level}
                </span>
              )}
              {selectedProject.type && (
                <span className="candidate-hhs-type">
                  {selectedProject.type}
                </span>
              )}
              <span className="candidate-hhs-meta-date">
                Assigned: {formatDate(selectedProject.assignedAt)}
              </span>
              {selectedProject.deadline &&
                (() => {
                  const modalStatus = getDeadlineStatus(
                    selectedProject.deadline
                  );
                  return (
                    <>
                      <span
                        className={`candidate-hhs-deadline ${
                          modalStatus?.state === "late" ? "is-overdue" : ""
                        }`}
                      >
                        Deadline: {formatDateTime(selectedProject.deadline)}
                      </span>
                      {modalStatus && (
                        <span
                          className={`candidate-hhs-remaining state-${modalStatus.state}`}
                        >
                          {modalStatus.label}
                        </span>
                      )}
                    </>
                  );
                })()}
            </div>

            <div className="candidate-hhs-modal-body">
              <div className="candidate-hhs-modal-block">
                <span>Description</span>
                <div>
                  {selectedProject.description || "No description provided."}
                </div>
              </div>

              {selectedProject.features && (
                <div className="candidate-hhs-modal-block">
                  <span>Optional Features</span>
                  <div>{selectedProject.features}</div>
                </div>
              )}

              {submitSuccess && (
                <div className="candidate-hhs-submit-alert is-success">
                  {submitSuccess}
                </div>
              )}

              {submitError && (
                <div className="candidate-hhs-submit-alert is-error">
                  {submitError}
                </div>
              )}

              {/* Submitted Summary OR Submission Form */}
              {selectedProject.submission && !isEditingSubmission ? (
                <div className="candidate-hhs-submission-view">
                  <div className="candidate-hhs-submission-header">
                    <div>
                      <h4>Your Submission</h4>
                      <span>
                        Submitted on{" "}
                        {formatDateTime(
                          selectedProject.submission.submittedAt
                        )}
                      </span>
                    </div>

                    {selectedProject.submission.canUpdate !== false ? (
                      <button
                        type="button"
                        className="candidate-hhs-update-sub-btn"
                        onClick={() => {
                          setLinkInput(selectedProject.submission?.link || "");
                          setZipFile(null);
                          setImageFiles([]);
                          setSubmitError("");
                          setSubmitSuccess("");
                          setIsEditingSubmission(true);
                        }}
                      >
                        Update Submission
                      </button>
                    ) : (
                      <span className="candidate-hhs-update-locked">
                        Update locked (24h window closed)
                      </span>
                    )}
                  </div>

                  {selectedProject.submission.link && (
                    <div className="candidate-hhs-submitted-item">
                      <span>Project Link</span>
                      <a
                        href={selectedProject.submission.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="candidate-hhs-submitted-link"
                      >
                        {selectedProject.submission.link}
                      </a>
                    </div>
                  )}

                  {selectedProject.submission.zipFile?.url && (
                    <div className="candidate-hhs-submitted-item">
                      <span>Source Code ZIP</span>
                      <a
                        href={resolveFileUrl(
                          selectedProject.submission.zipFile.url
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={
                          selectedProject.submission.zipFile.originalName
                        }
                        className="candidate-hhs-zip-download"
                      >
                        <span>
                          ⬇ {selectedProject.submission.zipFile.originalName}
                        </span>
                        {selectedProject.submission.zipFile.size > 0 && (
                          <small>
                            {formatFileSize(
                              selectedProject.submission.zipFile.size
                            )}
                          </small>
                        )}
                      </a>
                    </div>
                  )}

                  {selectedProject.submission.images?.length > 0 && (
                    <div className="candidate-hhs-submitted-item">
                      <span>
                        Project Images (
                        {selectedProject.submission.images.length})
                      </span>
                      <div className="candidate-hhs-submitted-images">
                        {selectedProject.submission.images.map((img, idx) => (
                          <a
                            key={img.filename || idx}
                            href={resolveFileUrl(img.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="candidate-hhs-submitted-thumb"
                            title={img.originalName}
                          >
                            <img
                              src={resolveFileUrl(img.url)}
                              alt={
                                img.originalName || `Project image ${idx + 1}`
                              }
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedProject.submission.feedback?.comment && (
                    <div className="candidate-hhs-submitted-item candidate-hhs-feedback-section">
                      <div className="candidate-hhs-feedback-top">
                        <span>Admin Feedback</span>
                        {selectedProject.submission.feedback.updatedAt && (
                          <small>
                            {formatDateTime(
                              selectedProject.submission.feedback.updatedAt
                            )}
                          </small>
                        )}
                      </div>

                      <p className="candidate-hhs-feedback-comment">
                        {selectedProject.submission.feedback.comment}
                      </p>

                      <div className="candidate-hhs-feedback-publish">
                        <span>
                          Show this feedback publicly on your profile?
                        </span>
                        <div className="candidate-hhs-feedback-actions">
                          <button
                            type="button"
                            className={`candidate-hhs-fb-btn yes ${
                              selectedProject.submission.feedback
                                .publishStatus === "approved"
                                ? "active"
                                : ""
                            }`}
                            disabled={updatingFeedbackVisibility}
                            onClick={() => handleFeedbackVisibility("approved")}
                          >
                            {selectedProject.submission.feedback
                              .publishStatus === "approved"
                              ? "✓ Yes (Public)"
                              : "Yes"}
                          </button>

                          <button
                            type="button"
                            className={`candidate-hhs-fb-btn no ${
                              selectedProject.submission.feedback
                                .publishStatus === "declined"
                                ? "active"
                                : ""
                            }`}
                            disabled={updatingFeedbackVisibility}
                            onClick={() => handleFeedbackVisibility("declined")}
                          >
                            {selectedProject.submission.feedback
                              .publishStatus === "declined"
                              ? "✕ No (Private)"
                              : "No"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <form
                  id="project-submission-form"
                  className="candidate-hhs-submit-form"
                  onSubmit={handleProjectSubmit}
                >
                  <div className="candidate-hhs-submit-form-head">
                    <h4>Submit Your Project</h4>
                    <p>
                      Provide at least one option below to submit your project.
                    </p>
                  </div>

                  {/* 1. Link */}
                  <div className="candidate-hhs-form-field">
                    <label htmlFor="submission-link">Project Link (URL)</label>
                    <input
                      id="submission-link"
                      type="text"
                      inputMode="url"
                      placeholder="https://github.com/username/project or live demo link"
                      value={linkInput}
                      onChange={(e) => {
                        setLinkInput(e.target.value);
                        setSubmitError("");
                      }}
                      disabled={submitting}
                    />
                  </div>

                  {/* 2. Source Code ZIP */}
                  <div className="candidate-hhs-form-field">
                    <label htmlFor="submission-zip">
                      Source Code (.zip file)
                    </label>
                    <input
                      ref={zipInputRef}
                      id="submission-zip"
                      type="file"
                      accept=".zip,application/zip,application/x-zip-compressed"
                      onChange={handleZipChange}
                      style={{ display: "none" }}
                    />
                    <div className="candidate-hhs-upload-box">
                      <button
                        type="button"
                        className="candidate-hhs-upload-trigger"
                        onClick={() => zipInputRef.current?.click()}
                        disabled={submitting}
                      >
                        {zipFile ? "Change ZIP File" : "+ Upload Source Code (.zip)"}
                      </button>
                      <small>Max size: 10MB · .zip format only</small>
                    </div>

                    {zipFile && (
                      <div className="candidate-hhs-file-chip">
                        <span className="candidate-hhs-file-name">
                           {zipFile.name} ({formatFileSize(zipFile.size)})
                        </span>
                        <button
                          type="button"
                          aria-label="Remove ZIP file"
                          disabled={submitting}
                          onClick={() => setZipFile(null)}
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 3. Multiple Images */}
                  <div className="candidate-hhs-form-field">
                    <label htmlFor="submission-images">
                      Project Images (Multiple)
                    </label>
                    <input
                      ref={imagesInputRef}
                      id="submission-images"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleImagesChange}
                      style={{ display: "none" }}
                    />
                    <div className="candidate-hhs-upload-box">
                      <button
                        type="button"
                        className="candidate-hhs-upload-trigger"
                        onClick={() => imagesInputRef.current?.click()}
                        disabled={submitting || imageFiles.length >= MAX_IMAGES}
                      >
                        + Upload Project Images
                      </button>
                      <small>
                        JPG, PNG, WEBP · Up to {MAX_IMAGES} images (5MB each)
                      </small>
                    </div>

                    {imageFiles.length > 0 && (
                      <div className="candidate-hhs-file-chips">
                        {imageFiles.map((img, idx) => (
                          <div
                            className="candidate-hhs-file-chip"
                            key={`${img.name}-${idx}`}
                          >
                            <span className="candidate-hhs-file-name">
                              🖼 {img.name} ({formatFileSize(img.size)})
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove ${img.name}`}
                              disabled={submitting}
                              onClick={() => removeImageFile(idx)}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </form>
              )}
            </div>

            <div className="candidate-hhs-modal-footer">
              {selectedProject.submission && isEditingSubmission ? (
                <button
                  type="button"
                  className="candidate-hhs-close-btn"
                  disabled={submitting}
                  onClick={() => {
                    setIsEditingSubmission(false);
                    setSubmitError("");
                    setZipFile(null);
                    setImageFiles([]);
                  }}
                >
                  Cancel
                </button>
              ) : (
                <button
                  type="button"
                  className="candidate-hhs-close-btn"
                  disabled={submitting}
                  onClick={closeProjectModal}
                >
                  Close
                </button>
              )}

              {(!selectedProject.submission || isEditingSubmission) && (
                <button
                  type="submit"
                  form="project-submission-form"
                  className="candidate-hhs-submit-btn"
                  disabled={submitting}
                >
                  {submitting ? "Submitting..." : "Submit Project"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </CandidateSectionPage>
  );
}

export default CompanyProjectsPage;
