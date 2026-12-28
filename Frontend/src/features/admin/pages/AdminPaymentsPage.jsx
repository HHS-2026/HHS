import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import {
  getAdminPayments,
  updateAdminPaymentStatus,
} from "../services/adminService";

import "./AdminPaymentsPage.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const getScreenshotUrl = (url) => {
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : `${API_BASE_URL}${url}`;
};

const STATUS_OPTIONS = ["All", "Pending", "Approved", "Rejected"];
const METHOD_OPTIONS = ["All", "Bank Transfer", "Easypaisa"];
const ROLE_OPTIONS = ["All", "Candidate", "Company"];

const formatFileSize = (bytes) => {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function AdminPaymentsPage() {
  const navigate = useNavigate();

  const [payments, setPayments] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [methodFilter, setMethodFilter] = useState("All");
  const [roleFilter, setRoleFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [updatingId, setUpdatingId] = useState("");
  const [viewingPayment, setViewingPayment] = useState(null);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAdminPayments();
      console.log("Payment screenshot data:", response.data?.map(p => p.screenshot));
      const list = Array.isArray(response.data) ? response.data : [];
      setPayments(list);
    } catch (err) {
      setError(err.message || "Unable to load payment proofs.");
      setPayments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  useEffect(() => {
    if (!feedback.message) return undefined;
    const timer = setTimeout(() => {
      setFeedback({ type: "", message: "" });
    }, 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!viewingPayment) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !updatingId) {
        setViewingPayment(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewingPayment, updatingId]);

  const stats = useMemo(
    () => ({
      total: payments.length,
      pending: payments.filter((p) => p.status === "Pending").length,
      approved: payments.filter((p) => p.status === "Approved").length,
      rejected: payments.filter((p) => p.status === "Rejected").length,
    }),
    [payments]
  );

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return payments.filter((item) => {
      const isCompany = item.payerRole === "company";
      const displayName = (
        isCompany
          ? item.company?.name || "Company"
          : item.candidate?.fullName || "Candidate"
      ).toLowerCase();
      const email = (
        item.user?.email ||
        item.company?.companyEmail ||
        item.candidate?.contactEmail ||
        ""
      ).toLowerCase();
      const plan = (item.planTitle || "").toLowerCase();
      const method = (item.paymentMethod || "").toLowerCase();
      const file = (item.screenshot?.originalName || "").toLowerCase();

      const matchesSearch =
        !query ||
        displayName.includes(query) ||
        email.includes(query) ||
        plan.includes(query) ||
        method.includes(query) ||
        file.includes(query);

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      const matchesMethod =
        methodFilter === "All" || item.paymentMethod === methodFilter;

      const itemRoleLabel = isCompany ? "Company" : "Candidate";
      const matchesRole =
        roleFilter === "All" || itemRoleLabel === roleFilter;

      return matchesSearch && matchesStatus && matchesMethod && matchesRole;
    });
  }, [payments, search, statusFilter, methodFilter, roleFilter]);

  const handleUpdateStatus = async (paymentId, nextStatus) => {
    if (updatingId) return;

    try {
      setUpdatingId(paymentId);

      const response = await updateAdminPaymentStatus(paymentId, nextStatus);
      const updated = response.data;

      if (updated) {
        setPayments((prev) =>
          prev.map((item) => (item._id === paymentId ? updated : item))
        );
        setViewingPayment((prev) =>
          prev && prev._id === paymentId ? updated : prev
        );
      } else {
        await fetchPayments();
      }

      setFeedback({
        type: "success",
        message:
          response.message ||
          `Payment proof marked as ${nextStatus.toLowerCase()}.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "Unable to update payment status.",
      });
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div className="admin-layout">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        <div className="admin-dashboard admin-payments-page">
          {/* Page Heading */}
          <div className="admin-page-heading">
            <div>
              <p>PAYMENT VERIFICATION</p>
              <h1>Payment Proofs</h1>
              <span>
                Review, approve, or reject candidate and company subscription
                payment proofs.
              </span>
            </div>

            <button
              type="button"
              className="admin-payment-refresh-btn"
              onClick={fetchPayments}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          {/* Statistics */}
          <div className="admin-stats-grid">
            <div className="admin-stat-card">
              <p>Total Proofs</p>
              <h2>{stats.total}</h2>
              <span>All submitted payment proofs</span>
            </div>

            <div className="admin-stat-card">
              <p>Pending Review</p>
              <h2 className="stat-pending">{stats.pending}</h2>
              <span>Awaiting admin verification</span>
            </div>

            <div className="admin-stat-card">
              <p>Approved</p>
              <h2 className="stat-approved">{stats.approved}</h2>
              <span>Verified &amp; plan activated</span>
            </div>

            <div className="admin-stat-card">
              <p>Rejected</p>
              <h2 className="stat-rejected">{stats.rejected}</h2>
              <span>Declined payment proofs</span>
            </div>
          </div>

          {/* Feedback Banner */}
          {feedback.message && (
            <div
              role="status"
              className={`admin-payment-feedback feedback-${feedback.type}`}
            >
              <span>{feedback.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setFeedback({ type: "", message: "" })}
              >
                ×
              </button>
            </div>
          )}

          {/* Payment Proof Records */}
          <section className="admin-payment-section">
            <div className="admin-section-heading">
              <h2>All Payment Proofs</h2>
              <span>
                {filteredPayments.length}{" "}
                {filteredPayments.length === 1 ? "record" : "records"}
              </span>
            </div>

            {/* Search & Filters */}
            <div className="admin-payment-toolbar">
              <input
                type="text"
                placeholder="Search by name, email, plan or file..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <div className="admin-payment-filters">
                <select
                  aria-label="Filter by account type"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === "All" ? "All Types" : opt}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === "All" ? "All Statuses" : opt}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by payment method"
                  value={methodFilter}
                  onChange={(e) => setMethodFilter(e.target.value)}
                >
                  {METHOD_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === "All" ? "All Methods" : opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="admin-payment-table-wrapper">
              <table className="admin-payment-table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Selected Plan</th>
                    <th>Method</th>
                    <th>Payment Proof</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="admin-empty-state">
                        Loading payment proofs...
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan="7" className="admin-empty-state">
                        {error}
                      </td>
                    </tr>
                  ) : filteredPayments.length > 0 ? (
                    filteredPayments.map((payment) => {
                     const proofUrl = getScreenshotUrl(payment.screenshot?.url);
                      const statusLower = (
                        payment.status || "Pending"
                      ).toLowerCase();
                      const isRowUpdating = updatingId === payment._id;
                      const isCompany = payment.payerRole === "company";
                      const payerName = isCompany
                        ? payment.company?.name || "Company"
                        : payment.candidate?.fullName || "Candidate";
                      const payerEmail =
                        payment.user?.email ||
                        payment.company?.companyEmail ||
                        payment.candidate?.contactEmail ||
                        "—";
                      const profilePath = isCompany
                        ? payment.company?._id
                          ? `/admin/companies/${payment.company._id}`
                          : ""
                        : payment.candidate?._id
                          ? `/admin/candidates/${payment.candidate._id}`
                          : "";

                      return (
                        <tr key={payment._id}>
                          <td>
                            <div className="admin-payment-candidate">
                              <div className="admin-payment-account-row">
                                {profilePath ? (
                                  <button
                                    type="button"
                                    className="admin-payment-candidate-link"
                                    onClick={() => navigate(profilePath)}
                                  >
                                    {payerName}
                                  </button>
                                ) : (
                                  <strong>{payerName}</strong>
                                )}
                                <span
                                  className={`admin-payment-role-tag role-${
                                    isCompany ? "company" : "candidate"
                                  }`}
                                >
                                  {isCompany ? "Company" : "Candidate"}
                                </span>
                              </div>
                              <span>{payerEmail}</span>
                            </div>
                          </td>

                          <td>
                            <span className="admin-payment-plan-badge">
                              {payment.planTitle || "Not specified"}
                            </span>
                          </td>

                          <td>
                            <span className="admin-payment-method-badge">
                              {payment.paymentMethod}
                            </span>
                          </td>

                          <td>
                            <div className="admin-payment-proof-cell">
                              {proofUrl && (
                                <button
                                  type="button"
                                  className="admin-payment-thumb"
                                  onClick={() => setViewingPayment(payment)}
                                  title="Click to inspect payment proof"
                                >
                                  <img
                                    src={proofUrl}
                                    alt={
                                      payment.screenshot?.originalName ||
                                      "Payment proof"
                                    }
                                  />
                                </button>
                              )}
                              <div className="admin-payment-proof-meta">
                                <span
                                  title={
                                    payment.screenshot?.originalName ||
                                    "Payment Proof"
                                  }
                                >
                                  {payment.screenshot?.originalName ||
                                    "Payment Proof"}
                                </span>
                                {payment.screenshot?.fileSize > 0 && (
                                  <small>
                                    {formatFileSize(
                                      payment.screenshot.fileSize
                                    )}
                                  </small>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="admin-payment-date">
                            {formatDateTime(payment.createdAt)}
                          </td>

                          <td>
                            <span
                              className={`admin-payment-status status-${statusLower}`}
                            >
                              {payment.status}
                            </span>
                          </td>

                          <td>
                            <div className="admin-payment-actions">
                              <button
                                type="button"
                                className="admin-payment-view-btn"
                                onClick={() => setViewingPayment(payment)}
                              >
                                View
                              </button>

                              <button
                                type="button"
                                className="admin-payment-approve-btn"
                                disabled={
                                  isRowUpdating ||
                                  payment.status === "Approved"
                                }
                                onClick={() =>
                                  handleUpdateStatus(payment._id, "Approved")
                                }
                              >
                                {isRowUpdating && payment.status !== "Approved"
                                  ? "..."
                                  : "Approve"}
                              </button>

                              <button
                                type="button"
                                className="admin-payment-reject-btn"
                                disabled={
                                  isRowUpdating ||
                                  payment.status === "Rejected"
                                }
                                onClick={() =>
                                  handleUpdateStatus(payment._id, "Rejected")
                                }
                              >
                                {isRowUpdating && payment.status !== "Rejected"
                                  ? "..."
                                  : "Reject"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="7" className="admin-empty-state">
                        No payment proofs found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      {/* View & Review Payment Proof Modal */}
      {viewingPayment && (
        <div
          className="admin-payment-modal-backdrop"
          onClick={() => !updatingId && setViewingPayment(null)}
        >
          <div
            className="admin-payment-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-proof-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-payment-modal-header">
              <div>
                <p>PAYMENT PROOF REVIEW</p>
                <h2 id="payment-proof-modal-title">
                  {(viewingPayment.payerRole === "company"
                    ? viewingPayment.company?.name || "Company"
                    : viewingPayment.candidate?.fullName || "Candidate")}{" "}
                  — {viewingPayment.planTitle || "Subscription Plan"}
                </h2>
              </div>

              <button
                type="button"
                className="admin-payment-modal-close"
                aria-label="Close modal"
                disabled={Boolean(updatingId)}
                onClick={() => setViewingPayment(null)}
              >
                ×
              </button>
            </div>

            <div className="admin-payment-modal-meta">
              <div>
                <span>Email</span>
                <strong>
                  {viewingPayment.user?.email ||
                    viewingPayment.company?.companyEmail ||
                    viewingPayment.candidate?.contactEmail ||
                    "—"}
                </strong>
              </div>
              <div>
                <span>Payment Method</span>
                <strong>{viewingPayment.paymentMethod}</strong>
              </div>
              <div>
                <span>Selected Plan</span>
                <strong>{viewingPayment.planTitle || "—"}</strong>
              </div>
              <div>
                <span>Submitted</span>
                <strong>{formatDateTime(viewingPayment.createdAt)}</strong>
              </div>
              <div>
                <span>Status</span>
                <span
                  className={`admin-payment-status status-${(
                    viewingPayment.status || "Pending"
                  ).toLowerCase()}`}
                >
                  {viewingPayment.status}
                </span>
              </div>
            </div>

            {viewingPayment.screenshot?.url && (
              <div className="admin-payment-modal-image-wrap">
                <img
                  src={getScreenshotUrl(viewingPayment.screenshot.url)}
                  alt={
                    viewingPayment.screenshot?.originalName || "Payment proof"
                  }
                />
                <a
                 href={getScreenshotUrl(viewingPayment.screenshot.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="admin-payment-open-original"
                >
                  Open Full Size ↗
                </a>
              </div>
            )}

            <div className="admin-payment-modal-footer">
              <button
                type="button"
                className="admin-payment-cancel-btn"
                disabled={Boolean(updatingId)}
                onClick={() => setViewingPayment(null)}
              >
                Close
              </button>

              <div className="admin-payment-modal-decisions">
                <button
                  type="button"
                  className="admin-payment-reject-btn"
                  disabled={
                    updatingId === viewingPayment._id ||
                    viewingPayment.status === "Rejected"
                  }
                  onClick={() =>
                    handleUpdateStatus(viewingPayment._id, "Rejected")
                  }
                >
                  {updatingId === viewingPayment._id &&
                  viewingPayment.status !== "Rejected"
                    ? "Updating..."
                    : "Reject Proof"}
                </button>

                <button
                  type="button"
                  className="admin-payment-approve-btn"
                  disabled={
                    updatingId === viewingPayment._id ||
                    viewingPayment.status === "Approved"
                  }
                  onClick={() =>
                    handleUpdateStatus(viewingPayment._id, "Approved")
                  }
                >
                  {updatingId === viewingPayment._id &&
                  viewingPayment.status !== "Approved"
                    ? "Updating..."
                    : "Approve Proof"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPaymentsPage;
