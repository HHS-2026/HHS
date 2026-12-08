
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";

import {
  getRecruiterDocument,
  getRecruiterById,
  reviewRecruiter,
} from "../services/adminService";

import "./AdminRecruiterDetailsPage.css";

function AdminRecruiterDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [recruiter, setRecruiter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingDocument, setLoadingDocument] = useState("");
  const [documentError, setDocumentError] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewLoading, setReviewLoading] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Fetch actual recruiter details
  useEffect(() => {
    const fetchRecruiter = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getRecruiterById(id);
        const recruiterData = response.data;

        setRecruiter(recruiterData);
        setReviewNotes(recruiterData.reviewNotes || "");
      } catch (err) {
        setError(err.message || "Unable to load recruiter details.");
      } finally {
        setLoading(false);
      }
    };

    fetchRecruiter();
  }, [id]);

  const formatStatus = (value) =>
    value
      ?.replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase()) || "—";

  const showValue = (value) => value || "—";

  const handleViewDocument = async (type) => {
    try {
      setDocumentError("");
      setLoadingDocument(type);

      const blob = await getRecruiterDocument(id, type);
      const fileURL = window.URL.createObjectURL(blob);

      const newTab = window.open(fileURL, "_blank");

      if (!newTab) {
        window.URL.revokeObjectURL(fileURL);
        throw new Error("Please allow pop-ups to view this document.");
      }

      newTab.opener = null;

      setTimeout(() => {
        window.URL.revokeObjectURL(fileURL);
      }, 60000);
    } catch (err) {
      setDocumentError(
        err.message || "Unable to open recruiter document."
      );
    } finally {
      setLoadingDocument("");
    }
  };

  // Approve or reject recruiter
  const handleRecruiterReview = async (status) => {
    const action = status === "approved" ? "approve" : "reject";

    
    try {
      setReviewLoading(status);
      setError("");
      setSuccessMessage("");

      const response = await reviewRecruiter(id, {
        verificationStatus: status,
        reviewNotes: reviewNotes.trim(),
      });

      if (response.data) {
        setRecruiter(response.data);
      } else {
        setRecruiter((previous) => ({
          ...previous,
          verificationStatus: status,
          reviewNotes: reviewNotes.trim(),
        }));
      }

      setSuccessMessage(
        `Recruiter ${action}d successfully.`
      );
    } catch (err) {
      setError(err.message || `Unable to ${action} recruiter.`);
    } finally {
      setReviewLoading("");
    }
  };

  const InfoItem = ({ label, value }) => (
    <div className="recruiter-info-item">
      <span className="recruiter-info-label">{label}</span>
      <span className="recruiter-info-value">{showValue(value)}</span>
    </div>
  );

  const DocumentCard = ({ title, description, document, type }) => (
    <div className="recruiter-document-card">
      <div className="recruiter-document-details">
        <h4>{title}</h4>
        <p>{description}</p>
        <span>
          {document?.originalName || "Document not uploaded"}
        </span>
      </div>

      <button
        type="button"
        className="recruiter-document-btn"
        disabled={!document?.originalName || loadingDocument === type}
        onClick={() => handleViewDocument(type)}
      >
        {loadingDocument === type ? "Opening..." : "View Document"}
      </button>
    </div>
  );

  if (loading) {
    return (
      <div className="admin-dashboard admin-recruiter-details-page">
        <AdminSidebar />
        <main className="admin-main">
          <AdminHeader />
          <div className="recruiter-details-page">
            <p>Loading recruiter details...</p>
          </div>
        </main>
      </div>
    );
  }

  if (error && !recruiter) {
    return (
      <div className="admin-dashboard admin-recruiter-details-page">
        <AdminSidebar />
        <main className="admin-main">
          <AdminHeader />
          <div className="recruiter-details-page">
            <p role="alert" style={{ color: "#ef4444" }}>
              {error}
            </p>

            <button
              type="button"
              className="back-to-recruiters-btn"
              onClick={() => navigate("/admin/recruiters")}
            >
              ← Back to Recruiters
            </button>
          </div>
        </main>
      </div>
    );
  }

  const canReview = [
    "not_submitted",
    "pending",
    "under_review",
  ].includes(recruiter?.verificationStatus);

  return (
    <div className="admin-dashboard admin-recruiter-details-page">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        <div className="recruiter-details-page">
          <div className="recruiter-details-heading">
            <div>
              <button
                type="button"
                className="back-to-recruiters-btn"
                onClick={() => navigate("/admin/recruiters")}
              >
                ← Back to Recruiters
              </button>

              <h1>Recruiter Review</h1>

              <p>
                Review recruiter information and verification documents.
              </p>
            </div>

            <span className="recruiter-review-status">
              {formatStatus(recruiter?.verificationStatus)}
            </span>
          </div>

          <div className="recruiter-review-id">
            <span>Recruiter ID</span>
            <strong>{id}</strong>
          </div>

          {error && (
            <p role="alert" style={{ color: "#ef4444" }}>
              {error}
            </p>
          )}

          {successMessage && (
            <p role="status" style={{ color: "#22c55e" }}>
              {successMessage}
            </p>
          )}

          <section className="recruiter-review-section">
            <h2>Personal Information</h2>

            <div className="recruiter-info-grid">
              <InfoItem label="Full Name" value={recruiter.fullName} />
              <InfoItem label="Email Address" value={recruiter.email} />
              <InfoItem label="Phone Number" value={recruiter.phone} />
              <InfoItem label="Job Title" value={recruiter.jobTitle} />
              <InfoItem label="Company Email" value={recruiter.companyEmail} />
            </div>

            <div className="recruiter-description">
              <span className="recruiter-info-label">
                Responsibilities
              </span>
              <p>{showValue(recruiter.responsibilities)}</p>
            </div>
          </section>

          <section className="recruiter-review-section">
            <h2>Company Information</h2>

            <div className="recruiter-info-grid">
              <InfoItem
                label="Legal Company Name"
                value={recruiter.company?.legalName}
              />
              <InfoItem
                label="Brand Name"
                value={recruiter.company?.brandName}
              />
              <InfoItem
                label="Company Email"
                value={recruiter.companyEmail}
              />
            </div>
          </section>

          <section className="recruiter-review-section">
            <h2>Administrator Confirmation</h2>

            <div className="recruiter-info-grid">
              <InfoItem
                label="Administrator Name"
                value={recruiter.administratorName}
              />
              <InfoItem
                label="Administrator Email"
                value={recruiter.administratorEmail}
              />
              <InfoItem
                label="Affiliation Confirmed"
                value={recruiter.administratorConfirmed ? "Yes" : "No"}
              />
            </div>
          </section>

          <section className="recruiter-review-section">
            <h2>Verification Documents</h2>

            <p className="recruiter-section-description">
              Review the documents submitted by this recruiter.
            </p>

            {documentError && (
              <p role="alert" style={{ color: "#ef4444" }}>
                {documentError}
              </p>
            )}

            <div className="recruiter-documents-list">
              <DocumentCard
                title="Company Affiliation Proof"
                description="Evidence confirming the recruiter's association with the company."
                document={recruiter.affiliationProof}
                type="affiliation"
              />

              <DocumentCard
                title="Identity Evidence"
                description="Identity document submitted by the recruiter."
                document={recruiter.identityEvidence}
                type="identity"
              />
            </div>
          </section>

          <section className="recruiter-review-section">
            <h2>Policy Agreements</h2>

            <div className="recruiter-policy-list">
              <InfoItem
                label="Conduct Policy"
                value={recruiter.acceptConductPolicy ? "Accepted" : "Not Accepted"}
              />

              <InfoItem
                label="Privacy Policy"
                value={recruiter.acceptPrivacyPolicy ? "Accepted" : "Not Accepted"}
              />

              <InfoItem
                label="Anti-Fraud Rules"
                value={recruiter.acceptAntiFraudRules ? "Accepted" : "Not Accepted"}
              />
            </div>
          </section>

          <section className="recruiter-review-section">
            <h2>Admin Review</h2>

            <p className="recruiter-section-description">
              Review the recruiter and provide your comments.
            </p>

            <label htmlFor="recruiterReviewNotes">
              Review Notes
            </label>

            <textarea
              id="recruiterReviewNotes"
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Enter your review comments..."
              maxLength={2000}
              rows={5}
              disabled={!canReview || Boolean(reviewLoading)}
            />

            <div className="recruiter-review-actions">
              <button
                type="button"
                className="reject-recruiter-btn"
                disabled={!canReview || Boolean(reviewLoading)}
                onClick={() => handleRecruiterReview("rejected")}
              >
                {reviewLoading === "rejected"
                  ? "Rejecting..."
                  : "Reject Recruiter"}
              </button>

              <button
                type="button"
                className="approve-recruiter-btn"
                disabled={!canReview || Boolean(reviewLoading)}
                onClick={() => handleRecruiterReview("approved")}
              >
                {reviewLoading === "approved"
                  ? "Approving..."
                  : "Approve Recruiter"}
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default AdminRecruiterDetailsPage;
