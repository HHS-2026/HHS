import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../routes";
import { sendAssistanceMessage } from "../services/messagingService";
import "./NeedAssistanceModal.css";

function NeedAssistanceModal({ isOpen, onClose, role = "candidate" }) {
  const navigate = useNavigate();
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sentNotice, setSentNotice] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setSubject("");
      setDetails("");
      setError("");
      setSentNotice("");
      setSubmitting(false);
      return;
    }

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, submitting]);

  if (!isOpen) return null;

  const messagesRoute =
    role === "company" ? ROUTES.companyMessages : ROUTES.candidateMessages;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedDetails = details.trim();
    const trimmedSubject = subject.trim();

    if (!trimmedDetails) {
      setError("Please enter your assistance details.");
      return;
    }

    const finalContent = trimmedSubject
      ? `[${trimmedSubject}] ${trimmedDetails}`
      : trimmedDetails;

    try {
      setSubmitting(true);
      setError("");
      const res = await sendAssistanceMessage(finalContent);
      setSentNotice(
        res.notice || "Your request has been sent to HHS Support."
      );
      setSubject("");
      setDetails("");
    } catch (err) {
      setError(err.message || "Failed to send assistance request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenMessages = () => {
    onClose();
    navigate(messagesRoute);
  };

  return (
    <div
      className="need-assistance-backdrop"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="need-assistance-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="need-assistance-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="need-assistance-header">
          <div>
            <span className="need-assistance-eyebrow">HHS SUPPORT</span>
            <h3 id="need-assistance-title">Need Assistance?</h3>
            <p>
              Send your question or issue details directly to the HHS Admin team.
              You can continue the conversation in Messages.
            </p>
          </div>
          <button
            type="button"
            className="need-assistance-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {sentNotice ? (
          <div className="need-assistance-success-box">
            <div className="need-assistance-success-icon">✓</div>
            <h4>Message Sent</h4>
            <p>{sentNotice}</p>
            <div className="need-assistance-actions">
              <button
                type="button"
                className="need-assistance-btn-secondary"
                onClick={onClose}
              >
                Close
              </button>
              <button
                type="button"
                className="need-assistance-btn-primary"
                onClick={handleOpenMessages}
              >
                Open Messages
              </button>
            </div>
          </div>
        ) : (
          <form className="need-assistance-form" onSubmit={handleSubmit}>
            <div className="need-assistance-field">
              <label htmlFor="assistance-subject">Topic (Optional)</label>
              <input
                id="assistance-subject"
                type="text"
                placeholder="e.g. Account, Payment, Job Posting, Profile..."
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                maxLength={120}
                disabled={submitting}
              />
            </div>

            <div className="need-assistance-field">
              <label htmlFor="assistance-details">Details *</label>
              <textarea
                id="assistance-details"
                rows={5}
                placeholder="Describe how we can help you..."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={3000}
                disabled={submitting}
                required
              />
              <span className="need-assistance-count">
                {details.length}/3000
              </span>
            </div>

            {error && <div className="need-assistance-error">{error}</div>}

            <div className="need-assistance-actions">
              <button
                type="button"
                className="need-assistance-btn-secondary"
                onClick={onClose}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="need-assistance-btn-primary"
                disabled={submitting || !details.trim()}
              >
                {submitting ? "Sending..." : "Save & Send"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default NeedAssistanceModal;
