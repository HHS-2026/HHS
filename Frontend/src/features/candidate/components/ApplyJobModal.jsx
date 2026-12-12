
import { useState } from "react";
import { applyForJob } from "../services/candidateApplicationService";

const ApplyJobModal = ({ job, onClose, onSuccess }) => {
  const [coverLetter, setCoverLetter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!job) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");

      await applyForJob(job._id, coverLetter);

      onSuccess?.();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Application submission failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="apply-modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <div
        className="apply-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="apply-modal-title"
      >
        <div className="apply-modal-header">
          <div>
            <h2 id="apply-modal-title">Apply for Job</h2>
            <p>{job.title}</p>
          </div>

          <button
            type="button"
            className="apply-modal-close"
            onClick={onClose}
            disabled={loading}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="coverLetter">
            Cover Letter
            <span className="optional-label"> (Optional)</span>
          </label>

          <textarea
            id="coverLetter"
            value={coverLetter}
            onChange={(e) => setCoverLetter(e.target.value)}
            placeholder="Introduce yourself and explain why you are interested in this job..."
            maxLength={3000}
            rows={7}
            disabled={loading}
          />

          <div className="cover-letter-count">
            {coverLetter.length}/3000 characters
          </div>

          {error && (
            <div className="apply-error">
              {error}
            </div>
          )}

          <div className="apply-modal-actions">
            <button
              type="button"
              className="apply-cancel-btn"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="job-apply-btn"
              disabled={loading}
            >
              {loading ? "Submitting..." : "Submit Application"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ApplyJobModal;
