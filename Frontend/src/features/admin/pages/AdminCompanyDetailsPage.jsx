
import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";

import {
  getCompanyById,
  getCompanyDocument,
  startCompanyReview,
  reviewCompany,
} from "../services/adminService";

import "./AdminCompanyDetailsPage.css";

function AdminCompanyDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [company, setCompany] = useState(null);
  const [reviewNotes, setReviewNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [documentLoading, setDocumentLoading] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch company details
  const loadCompany = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getCompanyById(id);
      const companyData = response.data;

      setCompany(companyData);
      setReviewNotes(companyData.reviewNotes || "");
    } catch (err) {
      setError(err.message || "Unable to load company details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCompany();
  }, [loadCompany]);

  const showValue = (value) => value || "—";

  const status = company?.verificationStatus || "not_submitted";

  const formatStatus = (value) => {
    return value
      ?.replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase()) || "—";
  };

  const InfoItem = ({ label, value }) => (
    <div className="company-info-item">
      <span className="company-info-label">{label}</span>
      <span className="company-info-value">{showValue(value)}</span>
    </div>
  );

  // Open a private company document
  const handleViewDocument = async (type) => {
    let previewWindow = null;

    try {
      setDocumentLoading(type);
      setError("");

      // Open the tab immediately to avoid popup blocking
      previewWindow = window.open("", "_blank");

      if (!previewWindow) {
        throw new Error(
          "Please allow pop-ups in your browser to view documents."
        );
      }

      const blob = await getCompanyDocument(id, type);
      const fileUrl = URL.createObjectURL(blob);

      previewWindow.location.href = fileUrl;

      // Release the temporary object URL later
      setTimeout(() => {
        URL.revokeObjectURL(fileUrl);
      }, 60000);
    } catch (err) {
      if (previewWindow && !previewWindow.closed) {
        previewWindow.close();
      }

      setError(err.message || "Unable to open document.");
    } finally {
      setDocumentLoading("");
    }
  };

  // Start company review
  const handleStartReview = async () => {
    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const response = await startCompanyReview(id);

      setSuccess(response.message || "Company review started.");
      await loadCompany();
    } catch (err) {
      setError(err.message || "Unable to start company review.");
    } finally {
      setActionLoading(false);
    }
  };

  // Approve or reject company
  const handleReview = async (verificationStatus) => {
    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const response = await reviewCompany(id, {
        verificationStatus,
        reviewNotes: reviewNotes.trim(),
      });

      setSuccess(
        response.message ||
          `Company ${verificationStatus} successfully.`
      );

      await loadCompany();
    } catch (err) {
      setError(err.message || "Unable to submit company review.");
    } finally {
      setActionLoading(false);
    }
  };

  const DocumentCard = ({ title, description, type, available }) => (
    <div className="company-document-card">
      <div className="company-document-details">
        <h4>{title}</h4>
        <p>{description}</p>
      </div>

      <button
        type="button"
        className="document-view-btn"
        disabled={!available || documentLoading === type}
        onClick={() => handleViewDocument(type)}
      >
        {documentLoading === type
          ? "Loading..."
          : available
          ? "View Document"
          : "Not Available"}
      </button>
    </div>
  );

  if (loading) {
    return (
      <div className="admin-dashboard admin-company-details-page">
        <AdminSidebar />
        <main className="admin-main">
          <AdminHeader />
          <div className="company-details-page">
            <p>Loading company details...</p>
          </div>
        </main>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="admin-dashboard admin-company-details-page">
        <AdminSidebar />
        <main className="admin-main">
          <AdminHeader />
          <div className="company-details-page">
            <button
              type="button"
              className="back-to-companies-btn"
              onClick={() => navigate("/admin/companies")}
            >
              ← Back to Companies
            </button>

            <p className="company-error-message">
              {error || "Company details not found."}
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="admin-dashboard admin-company-details-page">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        <div className="company-details-page">
          <div className="company-details-heading">
            <div>
              <button
                type="button"
                className="back-to-companies-btn"
                onClick={() => navigate("/admin/companies")}
              >
                ← Back to Companies
              </button>

              <h1>Company Review</h1>
              <p>
                Review company information and verification documents.
              </p>
            </div>

            <span className="company-review-status">
              {formatStatus(status)}
            </span>
          </div>

          {error && (
            <p className="company-error-message">{error}</p>
          )}

          {success && (
            <p className="company-success-message">{success}</p>
          )}

          <div className="company-review-id">
            <span>Company ID</span>
            <strong>{id}</strong>
          </div>

          {/* Company Information */}
          <section className="company-review-section">
            <h2>Company Information</h2>

            <div className="company-info-grid">
              <InfoItem label="Legal Name" value={company.legalName} />
              <InfoItem label="Brand Name" value={company.brandName} />
              <InfoItem label="Company Email" value={company.companyEmail} />
              <InfoItem label="Website" value={company.website} />
              <InfoItem
                label="Registration Number"
                value={company.registrationNumber}
              />
              <InfoItem
                label="Account Email"
                value={company.user?.email}
              />
            </div>
          </section>

          {/* Business Information */}
          <section className="company-review-section">
            <h2>Business Information</h2>

            <div className="company-info-grid">
              <InfoItem label="Country" value={company.country} />
              <InfoItem label="City" value={company.city} />
              <InfoItem
                label="Business Address"
                value={company.businessAddress}
              />
              <InfoItem
                label="Business Phone"
                value={company.businessPhone}
              />
            </div>
          </section>

          {/* Applicant Information */}
          <section className="company-review-section">
            <h2>Applicant Information</h2>

            <div className="company-info-grid">
              <InfoItem
                label="Applicant Name"
                value={company.applicantName}
              />
              <InfoItem
                label="Applicant Title"
                value={company.applicantTitle}
              />
              <InfoItem
                label="Authorized Representative"
                value={
                  company.applicantAuthorized === true
                    ? "Yes"
                    : company.applicantAuthorized === false
                    ? "No"
                    : "—"
                }
              />
            </div>
          </section>

          {/* Verification Documents */}
          <section className="company-review-section">
            <h2>Verification Documents</h2>

            <p className="section-description">
              Review the documents submitted by this company.
            </p>

            <div className="company-documents-list">
              <DocumentCard
                title="Company Registration Document"
                description="Registration evidence submitted by the company."
                type="registration"
                available={Boolean(company.evidenceFile?.originalName)}
              />

              <DocumentCard
                title="Applicant Identity Document"
                description="Identity evidence submitted by the applicant."
                type="identity"
                available={Boolean(
                  company.applicantIdentityEvidence?.originalName
                )}
              />
            </div>
          </section>

          {/* Admin Review */}
          <section className="company-review-section admin-review-section">
            <h2>Admin Review</h2>

            {company.reviewedAt && (
              <InfoItem
                label="Reviewed At"
                value={new Date(company.reviewedAt).toLocaleString()}
              />
            )}

            <label htmlFor="reviewNotes">Review Notes</label>

            <textarea
              id="reviewNotes"
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Enter your review comments..."
              maxLength={2000}
              rows={5}
              disabled={status !== "under_review" || actionLoading}
            />

            <div className="review-notes-footer">
              <span>{reviewNotes.length}/2000 characters</span>
            </div>

            <div className="company-review-actions">
              {status === "pending" && (
                <button
                  type="button"
                  className="approve-company-btn"
                  onClick={handleStartReview}
                  disabled={actionLoading}
                >
                  {actionLoading ? "Please wait..." : "Start Review"}
                </button>
              )}

              {status === "under_review" && (
                <>
                  <button
                    type="button"
                    className="reject-company-btn"
                    onClick={() => handleReview("rejected")}
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Please wait..." : "Reject Company"}
                  </button>

                  <button
                    type="button"
                    className="approve-company-btn"
                    onClick={() => handleReview("approved")}
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Please wait..." : "Approve Company"}
                  </button>
                </>
              )}

              {(status === "approved" || status === "rejected") && (
                <p>
                  This company has already been {status}.
                </p>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default AdminCompanyDetailsPage;
