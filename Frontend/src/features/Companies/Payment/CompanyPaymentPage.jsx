import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { ROUTES } from "../../../routes";
import {
  getCompanyPlansPublic,
  getMyCompanyPayments,
  saveCompanyPayment,
  deleteCompanyPayment,
} from "./companyPaymentService";
import "./CompanyPaymentPage.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const MAX_PROOF_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const PAYMENT_OPTIONS = [
  {
    id: "bank",
    methodValue: "Bank Transfer",
    badge: "01",
    heading: "1. Bank Transfer",
    subtitle: "Direct bank transfer via HBL",
    rows: [
      { label: "Bank Name", value: "HBL (Habib Bank Limited)" },
      { label: "Account Title", value: "Tajdar Khan" },
      {
        label: "Account Number",
        value: "05077900452103",
        copyKey: "company-bank-account",
      },
      { label: "Payment Method", value: "Bank Transfer" },
    ],
  },
  {
    id: "easypaisa",
    methodValue: "Easypaisa",
    badge: "02",
    heading: "2. EasyPaisa",
    subtitle: "Instant mobile wallet transfer",
    rows: [
      { label: "Name", value: "Tajdar Khan" },
      {
        label: "Number",
        value: "03469805944",
        copyKey: "company-easypaisa-number",
      },
      { label: "Payment Transfer", value: "Easypaisa" },
    ],
  },
];

const parsePlanFeatures = (detail = "") => {
  const raw = String(detail || "").trim();
  if (!raw) return [];

  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const items = [];

  for (const line of lines) {
    if (/^a[.)]\s+/i.test(line)) {
      items.push(...line.split(/(?:^|\s+)[a-z][.)]\s+/i));
    } else if (/^1[.)]\s+/.test(line)) {
      items.push(...line.split(/(?:^|\s+)\d+[.)]\s+/));
    } else if (line.includes("•")) {
      items.push(...line.split("•"));
    } else {
      items.push(line);
    }
  }

  return items
    .map((item) =>
      item.replace(/^(?:[a-z][.)]|\d+[.)]|[-•✓✔*])\s*/i, "").trim()
    )
    .filter(Boolean);
};

const extractPlanMeta = (plan) => {
  if (!plan) return null;
  const title = String(plan.title || "Company Plan").trim();
  const isFree = /\bfree\b/i.test(title);

  const priceMatch = title.match(
    /(?:\$|USD\s*|PKR\s*|Rs\.?\s*)\d+(?:[.,]\d+)?/i
  );
  const price = priceMatch ? priceMatch[0].trim() : isFree ? "$0" : "";

  const periodMatch = title.match(
    /\b(?:for\s+\d+\s+\w+|per\s+\w+|\/\s*(?:mo|month|yr|year)|monthly|yearly|annually)\b/i
  );
  const period = periodMatch
    ? periodMatch[0].trim()
    : isFree
      ? "Free Company Plan"
      : "Company Subscription";

  return {
    title,
    isFree,
    price,
    period,
    features: parsePlanFeatures(plan.detail),
    rawDetail: String(plan.detail || "").trim(),
  };
};

const readStoredCompanyPlan = () => {
  try {
    const raw = sessionStorage.getItem("selectedCompanyPlan");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const readUserPlanId = () => {
  try {
    const raw = sessionStorage.getItem("user");
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.subscriptionPlan?.id || null;
  } catch {
    return null;
  }
};

const formatFileSize = (bytes) => {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
  });
};

function CompanyPaymentPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlPlanId = searchParams.get("planId") || "";

  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(() =>
    readStoredCompanyPlan()
  );
  const [loadingPlans, setLoadingPlans] = useState(true);

  const [selectedMethod, setSelectedMethod] = useState("Bank Transfer");
  const [proofFile, setProofFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  const [payments, setPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [paymentsError, setPaymentsError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [lightboxImage, setLightboxImage] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    const loadCompanyPlans = async () => {
      try {
        setLoadingPlans(true);
        const fetchedPlans = await getCompanyPlansPublic().catch(() => []);
        if (!isMounted) return;

        const sorted = [...fetchedPlans].sort((a, b) => {
          const aFree = /\bfree\b/i.test(a.title || "") ? 0 : 1;
          const bFree = /\bfree\b/i.test(b.title || "") ? 0 : 1;
          return aFree - bFree;
        });

        setPlans(sorted);

        const stored = readStoredCompanyPlan();
        const userPlanId = readUserPlanId();

        let resolved = null;

        if (urlPlanId) {
          resolved = sorted.find((p) => p._id === urlPlanId) || null;
        }

        if (!resolved && stored?._id) {
          resolved = sorted.find((p) => p._id === stored._id) || stored;
        }

        if (!resolved && userPlanId) {
          resolved = sorted.find((p) => p._id === userPlanId) || null;
        }

        if (!resolved && sorted.length > 0) {
          resolved =
            sorted.find((p) => !/\bfree\b/i.test(p.title || "")) || sorted[0];
        }

        if (resolved) {
          setSelectedPlan(resolved);
          sessionStorage.setItem(
            "selectedCompanyPlan",
            JSON.stringify({
              _id: resolved._id,
              title: resolved.title,
              detail: resolved.detail,
              type: resolved.type,
            })
          );
        }
      } finally {
        if (isMounted) {
          setLoadingPlans(false);
        }
      }
    };

    loadCompanyPlans();

    return () => {
      isMounted = false;
    };
  }, [urlPlanId]);

  const handleChoosePlan = (plan) => {
    setSelectedPlan(plan);
    sessionStorage.setItem(
      "selectedCompanyPlan",
      JSON.stringify({
        _id: plan._id,
        title: plan.title,
        detail: plan.detail,
        type: plan.type,
      })
    );
    if (plan?._id) {
      setSearchParams({ planId: plan._id }, { replace: true });
    }
  };

  const selectedPlanMeta = useMemo(
    () => extractPlanMeta(selectedPlan),
    [selectedPlan]
  );

  const fetchPayments = useCallback(async () => {
    try {
      setLoadingPayments(true);
      setPaymentsError("");

      const data = await getMyCompanyPayments();
      setPayments(Array.isArray(data) ? data : []);
    } catch (err) {
      setPaymentsError(err.message || "Unable to load saved payment proofs.");
      setPayments([]);
    } finally {
      setLoadingPayments(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  useEffect(() => {
    if (!proofFile) {
      setPreviewUrl("");
      return undefined;
    }

    const objectUrl = URL.createObjectURL(proofFile);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [proofFile]);

  useEffect(() => {
    if (!lightboxImage) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setLightboxImage(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxImage]);

  const handleCopy = async (event, text, key) => {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((current) => (current === key ? "" : current));
      }, 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const applySelectedFile = (file) => {
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setUploadError(
        "Only JPG, JPEG, PNG and WEBP payment proofs are allowed."
      );
      return;
    }

    if (file.size > MAX_PROOF_SIZE) {
      setUploadError("Payment proof must be 5MB or smaller.");
      return;
    }

    setUploadError("");
    setUploadSuccess("");
    setProofFile(file);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    applySelectedFile(file);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    if (!saving) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    if (saving) return;

    const file = event.dataTransfer?.files?.[0] || null;
    applySelectedFile(file);
  };

  const handleClearFile = () => {
    setProofFile(null);
    setUploadError("");
  };

  const handleSavePayment = async (event) => {
    event.preventDefault();
    if (saving) return;

    setUploadError("");
    setUploadSuccess("");

    if (!proofFile) {
      setUploadError("Please select a payment proof before saving.");
      return;
    }

    try {
      setSaving(true);

      const response = await saveCompanyPayment({
        planId: selectedPlan?._id || "",
        planTitle: selectedPlan?.title || "",
        paymentMethod: selectedMethod,
        screenshot: proofFile,
      });

      const savedRecord = response?.data || null;

      if (savedRecord) {
        setPayments((prev) => [savedRecord, ...prev]);
      } else {
        await fetchPayments();
      }

      setProofFile(null);
      setUploadSuccess(
        response?.message || "Payment proof uploaded and saved successfully."
      );
    } catch (err) {
      setUploadError(err.message || "Unable to save payment proof.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePayment = async (paymentId) => {
    if (deletingId) return;

    try {
      setDeletingId(paymentId);
      setPaymentsError("");

      await deleteCompanyPayment(paymentId);
      setPayments((prev) => prev.filter((item) => item._id !== paymentId));
    } catch (err) {
      setPaymentsError(err.message || "Unable to remove payment proof.");
    } finally {
      setDeletingId("");
    }
  };

  return (
    <main className="company-payment-page">
      {/* Top Navigation Bar */}
      <header className="company-payment-topbar">
        <Link className="company-payment-brand" to={ROUTES.home}>
          <span className="company-payment-brand-mark" aria-hidden="true">
            H
          </span>
          <span>HIRE AND HIRED STARS</span>
        </Link>

        <nav className="company-payment-topbar-actions">
          <Link className="company-payment-nav-link" to={ROUTES.companyProfile}>
            Company Profile <span aria-hidden="true">↗</span>
          </Link>
          <Link className="company-payment-nav-link" to={ROUTES.companyJobs}>
            My Jobs <span aria-hidden="true">↗</span>
          </Link>
          <Link
            className="company-payment-nav-link"
            to={ROUTES.companyApplications}
          >
            View Applications <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </header>

      <div className="company-payment-shell">
        <section className="company-payment-intro">
          <p className="company-payment-eyebrow">COMPANY SUBSCRIPTION</p>
          <h1>Payment &amp; Plan Verification</h1>
          <p>
            Review your selected company subscription plan, complete payment
            using the official details below, and upload your payment proof.
          </p>
        </section>

        <div className="company-payment-stack">
          {/* 1. Selected Plan */}
          <section className="company-payment-panel">
            <div className="company-payment-panel-heading">
              <div>
                <h3>Selected Plan</h3>
                <p>Details of the company subscription plan you selected.</p>
              </div>

              <Link
                to={`${ROUTES.companies}#pricing`}
                className="company-payment-browse-link"
              >
                Browse All Plans ↗
              </Link>
            </div>

            {loadingPlans && !selectedPlanMeta ? (
              <div className="company-payment-empty">
                <p>Loading selected plan details...</p>
              </div>
            ) : selectedPlanMeta ? (
              <div className="company-selected-plan-body">
                {plans.length > 1 && (
                  <div className="company-plan-switcher">
                    <span>Switch Plan:</span>
                    <div className="company-plan-switcher-pills">
                      {plans.map((plan) => (
                        <button
                          key={plan._id}
                          type="button"
                          onClick={() => handleChoosePlan(plan)}
                          className={`company-plan-pill ${
                            selectedPlan?._id === plan._id ? "active" : ""
                          }`}
                        >
                          {plan.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="company-selected-plan-card">
                  <div className="company-selected-plan-header">
                    <div>
                      <span className="company-selected-plan-eyebrow">
                        SELECTED COMPANY PLAN
                      </span>
                      <h4>{selectedPlanMeta.title}</h4>
                      <p>{selectedPlanMeta.period}</p>
                    </div>

                    {selectedPlanMeta.price && (
                      <div className="company-selected-plan-price">
                        <strong>{selectedPlanMeta.price}</strong>
                        <span>{selectedPlanMeta.period}</span>
                      </div>
                    )}
                  </div>

                  {selectedPlanMeta.features.length > 0 ? (
                    <ul className="company-selected-plan-features">
                      {selectedPlanMeta.features.map((feature, index) => (
                        <li key={`company-plan-feat-${index}`}>
                          <span className="company-plan-check">✓</span>
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    selectedPlanMeta.rawDetail && (
                      <p className="company-selected-plan-raw">
                        {selectedPlanMeta.rawDetail}
                      </p>
                    )
                  )}
                </div>
              </div>
            ) : (
              <div className="company-payment-empty">
                <p>
                  No plan selected yet.{" "}
                  <Link
                    to={`${ROUTES.companies}#pricing`}
                    className="company-payment-inline-link"
                  >
                    Choose a plan from Company Pricing
                  </Link>
                  .
                </p>
              </div>
            )}
          </section>

          {/* 2. Payment Details */}
          <section className="company-payment-panel">
            <div className="company-payment-panel-heading">
              <div>
                <h3>Payment Details</h3>
                <p>
                  Use either Bank Transfer or EasyPaisa to complete your
                  payment.
                </p>
              </div>
              <span className="company-payment-badge-pill">
                Official Accounts
              </span>
            </div>

            <div className="company-payment-methods-grid">
              {PAYMENT_OPTIONS.map((option) => {
                const isSelected = selectedMethod === option.methodValue;

                return (
                  <div
                    key={option.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedMethod(option.methodValue)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedMethod(option.methodValue);
                      }
                    }}
                    className={`company-payment-card ${
                      isSelected ? "is-selected" : ""
                    }`}
                  >
                    <div className="company-payment-card-head">
                      <div className="company-payment-card-title">
                        <span className="company-payment-num">
                          {option.badge}
                        </span>
                        <div>
                          <h4>{option.heading}</h4>
                          <p>{option.subtitle}</p>
                        </div>
                      </div>

                      <span
                        className={`company-payment-select-pill ${
                          isSelected ? "active" : ""
                        }`}
                      >
                        {isSelected ? "● Selected" : "Select"}
                      </span>
                    </div>

                    <div className="company-payment-rows">
                      {option.rows.map((row) => (
                        <div className="company-payment-row" key={row.label}>
                          <span className="company-payment-row-label">
                            {row.label}
                          </span>

                          <div className="company-payment-row-value">
                            <strong>{row.value}</strong>
                            {row.copyKey && (
                              <button
                                type="button"
                                className="company-payment-copy-btn"
                                onClick={(e) =>
                                  handleCopy(e, row.value, row.copyKey)
                                }
                              >
                                {copiedKey === row.copyKey ? "Copied!" : "Copy"}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. Upload Payment Proof */}
          <section className="company-payment-panel">
            <div className="company-payment-panel-heading">
              <div>
                <h3>Upload Payment Proof</h3>
                <p>
                  Select the payment method you used, upload your payment proof,
                  and click Save.
                </p>
              </div>
              {selectedPlan?.title && (
                <span className="company-payment-badge-pill">
                  Plan: {selectedPlan.title}
                </span>
              )}
            </div>

            <form
              className="company-payment-upload-form"
              onSubmit={handleSavePayment}
            >
              <div className="company-payment-field">
                <label>Payment Method</label>
                <div className="company-payment-method-tabs">
                  {PAYMENT_OPTIONS.map((option) => (
                    <button
                      key={option.methodValue}
                      type="button"
                      disabled={saving}
                      onClick={() => setSelectedMethod(option.methodValue)}
                      className={`company-payment-method-tab ${
                        selectedMethod === option.methodValue ? "active" : ""
                      }`}
                    >
                      {option.methodValue}
                    </button>
                  ))}
                </div>
              </div>

              <div className="company-payment-field">
                <label>Payment Proof</label>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  style={{ display: "none" }}
                />

                {!proofFile ? (
                  <div
                    className={`company-payment-dropzone ${
                      isDragging ? "is-dragging" : ""
                    }`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => !saving && fileInputRef.current?.click()}
                  >
                    <div className="company-payment-dropzone-icon">⬆</div>
                    <h4>Click to upload or drag and drop payment proof</h4>
                    <p>Supported formats: JPG, JPEG, PNG, WEBP (Max 5MB)</p>
                    <button
                      type="button"
                      className="company-payment-choose-btn"
                      disabled={saving}
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                    >
                      Choose Payment Proof
                    </button>
                  </div>
                ) : (
                  <div className="company-payment-preview-card">
                    {previewUrl && (
                      <div className="company-payment-preview-img-wrap">
                        <img
                          src={previewUrl}
                          alt="Selected payment proof preview"
                        />
                      </div>
                    )}

                    <div className="company-payment-preview-meta">
                      <div>
                        <strong>{proofFile.name}</strong>
                        <span>
                          {formatFileSize(proofFile.size)} · {selectedMethod}
                          {selectedPlan?.title ? ` · ${selectedPlan.title}` : ""}
                        </span>
                      </div>

                      <div className="company-payment-preview-actions">
                        <button
                          type="button"
                          className="company-payment-secondary-btn"
                          disabled={saving}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          Change
                        </button>
                        <button
                          type="button"
                          className="company-payment-remove-btn"
                          disabled={saving}
                          onClick={handleClearFile}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {uploadError && (
                <div className="company-payment-alert is-error">
                  {uploadError}
                </div>
              )}

              {uploadSuccess && (
                <div className="company-payment-alert is-success">
                  {uploadSuccess}
                </div>
              )}

              <div className="company-payment-submit-row">
                <button
                  type="submit"
                  className="company-payment-save-btn"
                  disabled={saving || !proofFile}
                >
                  {saving ? "Saving Payment Proof..." : "Save Payment Proof"}
                </button>
              </div>
            </form>
          </section>

          {/* 4. Saved Payment Proofs */}
          <section className="company-payment-panel">
            <div className="company-payment-panel-heading">
              <div>
                <h3>Saved Payment Proofs</h3>
                <p>Your uploaded payment proofs and verification status.</p>
              </div>
              <span className="company-payment-badge-pill">
                {payments.length} {payments.length === 1 ? "Record" : "Records"}
              </span>
            </div>

            {paymentsError && (
              <div
                className="company-payment-alert is-error"
                style={{ marginTop: "18px" }}
              >
                {paymentsError}
              </div>
            )}

            {loadingPayments ? (
              <div className="company-payment-empty">
                <p>Loading saved payment proofs...</p>
              </div>
            ) : payments.length === 0 ? (
              <div className="company-payment-empty">
                <p>
                  No payment proof uploaded yet. Upload your payment proof above
                  and click Save.
                </p>
              </div>
            ) : (
              <div className="company-payment-history-list">
                {payments.map((payment) => {
                  const fullImageUrl = payment.screenshot?.url
                    ? `${API_BASE_URL}${payment.screenshot.url}`
                    : "";
                  const statusLower = String(payment.status || "Pending")
                    .trim()
                    .toLowerCase();
                  const displayStatus =
                    statusLower === "approved"
                      ? "Approved"
                      : statusLower === "rejected"
                        ? "Rejected"
                        : "Pending";
                  const canRemove =
                    statusLower !== "approved" && statusLower === "pending";

                  return (
                    <div
                      className="company-payment-history-item"
                      key={payment._id}
                    >
                      {fullImageUrl && (
                        <button
                          type="button"
                          className="company-payment-history-thumb"
                          onClick={() =>
                            setLightboxImage({
                              url: fullImageUrl,
                              name:
                                payment.screenshot?.originalName ||
                                "Payment Proof",
                            })
                          }
                          title="Click to preview payment proof"
                        >
                          <img
                            src={fullImageUrl}
                            alt={
                              payment.screenshot?.originalName ||
                              "Payment proof"
                            }
                          />
                        </button>
                      )}

                      <div className="company-payment-history-info">
                        <div className="company-payment-history-top">
                          <strong>{payment.paymentMethod}</strong>
                          {payment.planTitle && (
                            <span className="company-payment-plan-tag">
                              {payment.planTitle}
                            </span>
                          )}
                          <span
                            className={`company-payment-status status-${statusLower}`}
                          >
                            {displayStatus}
                          </span>
                        </div>

                        <p className="company-payment-history-file">
                          {payment.screenshot?.originalName || "Payment Proof"}
                          {payment.screenshot?.fileSize
                            ? ` (${formatFileSize(payment.screenshot.fileSize)})`
                            : ""}
                        </p>

                        <small>
                          Saved on {formatDateTime(payment.createdAt)}
                        </small>
                      </div>

                      <div className="company-payment-history-actions">
                        {fullImageUrl && (
                          <button
                            type="button"
                            className="company-payment-secondary-btn"
                            onClick={() =>
                              setLightboxImage({
                                url: fullImageUrl,
                                name:
                                  payment.screenshot?.originalName ||
                                  "Payment Proof",
                              })
                            }
                          >
                            View
                          </button>
                        )}

                        {canRemove && (
                          <button
                            type="button"
                            className="company-payment-remove-btn"
                            disabled={deletingId === payment._id}
                            onClick={() => handleDeletePayment(payment._id)}
                          >
                            {deletingId === payment._id
                              ? "Removing..."
                              : "Remove"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          className="company-payment-lightbox"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="company-payment-lightbox-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="company-payment-lightbox-bar">
              <span>{lightboxImage.name}</span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Close preview"
              >
                ×
              </button>
            </div>
            <img src={lightboxImage.url} alt={lightboxImage.name} />
          </div>
        </div>
      )}
    </main>
  );
}

export default CompanyPaymentPage;
