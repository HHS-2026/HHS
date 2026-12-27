import { useCallback, useEffect, useMemo, useState } from "react";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import {
  getAllPlans,
  createPlan,
  updatePlan,
  deletePlan,
} from "../services/adminService";

import "./AdminPlansPage.css";

const PLAN_TYPES = ["Candidate", "Companies"];
const PLAN_TITLE_MIN = 3;
const PLAN_TITLE_MAX = 80;

const INITIAL_FORM = {
  type: "Candidate",
  title: "",
  detail: "",
  price: "0",
  currency: "PKR",
  billingInterval: "lifetime",
  features: {
    mockInterviewLimit: "0",
    projectAssignmentLimit: "0",
    projectAssignmentWindowDays: "",
    internshipDurationDays: "0",
   jobApplicationLimit: "",
unlimitedJobApplications: false,
    weeklyCompetitionLimit: "0",

    // Company features
    companyInterviewLimit: "0",
    jobDisplayLimit: "0",
    unlimitedJobDisplays: false,
    candidateShortlistLimit: "0",
  },
  isActive: true,
};

function AdminPlansPage() {
  const [plans, setPlans] = useState([]);
  const [stats, setStats] = useState({
    totalPlans: 0,
    candidatePlans: 0,
    companyPlans: 0,
  });

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  // Add / Edit Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // View Details Modal state
  const [viewingPlan, setViewingPlan] = useState(null);

  // Delete Modal state
  const [deletingPlan, setDeletingPlan] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPlans = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAllPlans({ page: 1, limit: 100 });
      const list = response.data || [];
      setPlans(list);

      if (response.stats) {
        setStats(response.stats);
      } else {
        setStats({
          totalPlans: list.length,
          candidatePlans: list.filter((p) => p.type === "Candidate").length,
          companyPlans: list.filter((p) => p.type === "Companies").length,
        });
      }
    } catch (err) {
      setError(err.message || "Unable to load plans.");
      setPlans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  useEffect(() => {
    if (!feedback.message) return;
    const timer = setTimeout(() => {
      setFeedback({ type: "", message: "" });
    }, 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (isFormOpen && !submitting) closeFormModal();
        if (viewingPlan) setViewingPlan(null);
        if (deletingPlan && !deleting) setDeletingPlan(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFormOpen, submitting, viewingPlan, deletingPlan, deleting]);

  const filteredPlans = useMemo(() => {
    const query = search.trim().toLowerCase();

    return plans.filter((plan) => {
      const matchesSearch =
        !query ||
        (plan.title || "").toLowerCase().includes(query) ||
        (plan.detail || "").toLowerCase().includes(query) ||
        (plan.type || "").toLowerCase().includes(query);

      const matchesType = typeFilter === "All" || plan.type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [plans, search, typeFilter]);

  const openAddModal = () => {
    setEditingPlan(null);
    setFormData(INITIAL_FORM);
    setFormError("");
    setIsFormOpen(true);
  };

  const openEditModal = (plan) => {
    setEditingPlan(plan);

    setFormData({
      type: PLAN_TYPES.includes(plan.type) ? plan.type : "Candidate",
      title: plan.title || "",
      detail: plan.detail || "",
      price: String(plan.price ?? 0),
      currency: plan.currency || "PKR",
      billingInterval: plan.billingInterval || "lifetime",
      features: {
        mockInterviewLimit: String(plan.features?.mockInterviewLimit ?? 0),
        projectAssignmentLimit: String(
          plan.features?.projectAssignmentLimit ?? 0,
        ),
        projectAssignmentWindowDays:
          plan.features?.projectAssignmentWindowDays == null
            ? ""
            : String(plan.features.projectAssignmentWindowDays),
        internshipDurationDays: String(
          plan.features?.internshipDurationDays ?? 0,
        ),
       jobApplicationLimit:
  plan.features?.jobApplicationLimit == null
    ? ""
    : String(plan.features.jobApplicationLimit),
unlimitedJobApplications:
  plan.features?.unlimitedJobApplications === true,
        weeklyCompetitionLimit: String(
          plan.features?.weeklyCompetitionLimit ?? 0,
        ),
        //company
        companyInterviewLimit: String(
          plan.features?.companyInterviewLimit ?? 0,
        ),
        jobDisplayLimit: String(plan.features?.jobDisplayLimit ?? 0),
        unlimitedJobDisplays: plan.features?.unlimitedJobDisplays === true,
        candidateShortlistLimit: String(
          plan.features?.candidateShortlistLimit ?? 0,
        ),
      },
      isActive: plan.isActive !== false,
    });

    setFormError("");
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    setIsFormOpen(false);
    setEditingPlan(null);
    setFormError("");
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const trimmedTitle = formData.title.trim();
    if (!trimmedTitle) {
      setFormError("Plan title is required.");
      return;
    }

    if (trimmedTitle.length < PLAN_TITLE_MIN) {
      setFormError(`Plan title must be at least ${PLAN_TITLE_MIN} characters.`);
      return;
    }

    if (trimmedTitle.length > PLAN_TITLE_MAX) {
      setFormError(`Plan title cannot exceed ${PLAN_TITLE_MAX} characters.`);
      return;
    }

    const trimmedDetail = formData.detail.trim();
    if (!trimmedDetail) {
      setFormError("Plan detail is required.");
      return;
    }

    const features =
      formData.type === "Companies"
        ? {
            companyInterviewLimit: Number(
              formData.features.companyInterviewLimit || 0,
            ),
            jobDisplayLimit: formData.features.unlimitedJobDisplays
              ? 0
              : Number(formData.features.jobDisplayLimit || 0),
            unlimitedJobDisplays: formData.features.unlimitedJobDisplays,
            candidateShortlistLimit: Number(
              formData.features.candidateShortlistLimit || 0,
            ),
          }
        : {
            mockInterviewLimit: Number(
              formData.features.mockInterviewLimit || 0,
            ),
            projectAssignmentLimit: Number(
              formData.features.projectAssignmentLimit || 0,
            ),
            projectAssignmentWindowDays:
              formData.features.projectAssignmentWindowDays === ""
                ? null
                : Number(formData.features.projectAssignmentWindowDays),
            internshipDurationDays: Number(
              formData.features.internshipDurationDays || 0,
            ),
            jobApplicationLimit:
  formData.features.unlimitedJobApplications ||
  formData.features.jobApplicationLimit === ""
    ? null
    : Number(formData.features.jobApplicationLimit),
unlimitedJobApplications:
  formData.features.unlimitedJobApplications,
            weeklyCompetitionLimit: Number(
              formData.features.weeklyCompetitionLimit || 0,
            ),
          };

    const payload = {
      type: formData.type,
      title: trimmedTitle,
      detail: trimmedDetail,
      price: Number(formData.price || 0),
      currency: "PKR",
      billingInterval: formData.billingInterval,
      features,
      isActive: formData.isActive,
    };

    try {
      setSubmitting(true);

      if (editingPlan) {
        await updatePlan(editingPlan._id, payload);
        setFeedback({
          type: "success",
          message: `Plan "${trimmedTitle}" updated successfully.`,
        });
      } else {
        await createPlan(payload);
        setFeedback({
          type: "success",
          message: `Plan "${trimmedTitle}" added successfully.`,
        });
      }

      closeFormModal();
      await fetchPlans();
    } catch (err) {
      setFormError(err.message || "Unable to save plan.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingPlan) return;

    try {
      setDeleting(true);
      await deletePlan(deletingPlan._id);
      setFeedback({
        type: "success",
        message: `Plan "${deletingPlan.title}" deleted successfully.`,
      });
      setDeletingPlan(null);
      await fetchPlans();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "Unable to delete plan.",
      });
      setDeletingPlan(null);
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="admin-layout">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        <div className="admin-dashboard admin-plans-page">
          {/* Page Heading */}
          <div className="admin-page-heading">
            <div>
              <p>SUBSCRIPTION MANAGEMENT</p>
              <h1>Plans</h1>
              <span>
                Create and manage subscription plans for candidates and
                companies.
              </span>
            </div>

            <button
              type="button"
              className="admin-plan-add-btn"
              onClick={openAddModal}
            >
              + Add Plan
            </button>
          </div>

          {/* Statistics */}
          <div className="admin-stats-grid">
            <div className="admin-stat-card">
              <p>Total Plans</p>
              <h2>{stats.totalPlans}</h2>
              <span>All subscription plans</span>
            </div>

            <div className="admin-stat-card">
              <p>Candidate Plans</p>
              <h2>{stats.candidatePlans}</h2>
              <span>Plans for candidates</span>
            </div>

            <div className="admin-stat-card">
              <p>Company Plans</p>
              <h2>{stats.companyPlans}</h2>
              <span>Plans for companies</span>
            </div>
          </div>

          {/* Feedback Banner */}
          {feedback.message && (
            <div
              role="status"
              className={`admin-plan-feedback feedback-${feedback.type}`}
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

          {/* Plan Records */}
          <section className="admin-plan-section">
            <div className="admin-section-heading">
              <h2>All Plans</h2>
              <span>
                {filteredPlans.length}{" "}
                {filteredPlans.length === 1 ? "plan" : "plans"}
              </span>
            </div>

            {/* Search and Filter */}
            <div className="admin-plan-toolbar">
              <input
                type="text"
                placeholder="Search by title, detail or type..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <select
                aria-label="Filter by type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="All">All Types</option>
                {PLAN_TYPES.map((typeOption) => (
                  <option key={typeOption} value={typeOption}>
                    {typeOption}
                  </option>
                ))}
              </select>
            </div>

            {/* Plans Table */}
            <div className="admin-plan-table-wrapper">
              <table className="admin-plan-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Type</th>
                    <th>Created Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="4" className="admin-empty-state">
                        Loading plans...
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan="4" className="admin-empty-state">
                        {error}
                      </td>
                    </tr>
                  ) : filteredPlans.length > 0 ? (
                    filteredPlans.map((plan) => (
                      <tr key={plan._id}>
                        <td>
                          <div className="admin-plan-title" title={plan.title}>
                            <strong>{plan.title}</strong>
                            <span
                              className="admin-plan-detail-preview"
                              title={plan.detail || "No detail"}
                            >
                              {plan.detail || "No detail added"}
                            </span>
                          </div>
                        </td>

                        <td>
                          <span
                            className={`admin-plan-type type-${(
                              plan.type || ""
                            ).toLowerCase()}`}
                          >
                            {plan.type}
                          </span>
                        </td>

                        <td>{formatDate(plan.createdAt)}</td>

                        <td>
                          <div className="admin-plan-actions">
                            <button
                              type="button"
                              className="admin-plan-view-btn"
                              onClick={() => setViewingPlan(plan)}
                            >
                              View
                            </button>

                            <button
                              type="button"
                              className="admin-plan-edit-btn"
                              onClick={() => openEditModal(plan)}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="admin-plan-delete-btn"
                              onClick={() => setDeletingPlan(plan)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="admin-empty-state">
                        No plans found. Click "+ Add Plan" to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      {/* Add / Edit Plan Modal */}
      {isFormOpen && (
        <div
          className="admin-plan-modal-backdrop"
          onClick={() => !submitting && closeFormModal()}
        >
          <div
            className="admin-plan-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="plan-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-plan-modal-header">
              <div>
                <p>SUBSCRIPTION MANAGEMENT</p>
                <h2 id="plan-modal-title">
                  {editingPlan ? "Edit Plan" : "Add New Plan"}
                </h2>
              </div>

              <button
                type="button"
                className="admin-plan-modal-close"
                aria-label="Close modal"
                disabled={submitting}
                onClick={closeFormModal}
              >
                ×
              </button>
            </div>

            <form className="admin-plan-form" onSubmit={handleFormSubmit}>
              {formError && (
                <div className="admin-plan-form-error">{formError}</div>
              )}

              <div className="admin-plan-field">
                <label htmlFor="plan-type">Type</label>
                <select
                  id="plan-type"
                  value={formData.type}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, type: e.target.value }))
                  }
                  required
                >
                  {PLAN_TYPES.map((typeOption) => (
                    <option key={typeOption} value={typeOption}>
                      {typeOption}
                    </option>
                  ))}
                </select>
              </div>

              <div className="admin-plan-field">
                <div className="admin-plan-label-row">
                  <label htmlFor="plan-title">Title</label>
                  <span
                    className={`admin-plan-char-count ${
                      formData.title.length >= PLAN_TITLE_MAX ? "at-limit" : ""
                    }`}
                  >
                    {formData.title.length} / {PLAN_TITLE_MAX}
                  </span>
                </div>
                <input
                  id="plan-title"
                  type="text"
                  placeholder="e.g. Pro Monthly Plan"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      title: e.target.value.slice(0, PLAN_TITLE_MAX),
                    }))
                  }
                  minLength={PLAN_TITLE_MIN}
                  maxLength={PLAN_TITLE_MAX}
                  autoFocus
                  required
                />
              </div>

              <div className="admin-plan-field">
                <label htmlFor="plan-detail">Detail</label>
                <textarea
                  id="plan-detail"
                  rows={5}
                  placeholder="Enter plan benefits, pricing details, and included features..."
                  value={formData.detail}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, detail: e.target.value }))
                  }
                  required
                />
              </div>

              {/* Pricing */}
              <div className="admin-plan-field">
                <label htmlFor="plan-price">Price (PKR)</label>
                <input
                  id="plan-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      price: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              {formData.type === "Companies" && (
                <>
                  <div className="admin-plan-field">
                    <label>HHS Interviews (Recommended Candidates)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={formData.features.companyInterviewLimit}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          features: {
                            ...prev.features,
                            companyInterviewLimit: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>

                  <div className="admin-plan-field">
                    <label>Job Displays on Platform</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      disabled={formData.features.unlimitedJobDisplays}
                      value={formData.features.jobDisplayLimit}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          features: {
                            ...prev.features,
                            jobDisplayLimit: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>

                  <div className="admin-plan-field">
                    <label>
                      <input
                        type="checkbox"
                        checked={formData.features.unlimitedJobDisplays}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            features: {
                              ...prev.features,
                              unlimitedJobDisplays: e.target.checked,
                              jobDisplayLimit: e.target.checked
                                ? "0"
                                : prev.features.jobDisplayLimit,
                            },
                          }))
                        }
                      />
                      Unlimited Job Displays
                    </label>
                  </div>

                  <div className="admin-plan-field">
                    <label>Candidate Shortlisting Limit</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={formData.features.candidateShortlistLimit}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          features: {
                            ...prev.features,
                            candidateShortlistLimit: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>
                </>
              )}

              <div className="admin-plan-field">
                <label htmlFor="plan-billing">Billing Interval</label>
                <select
                  id="plan-billing"
                  value={formData.billingInterval}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      billingInterval: e.target.value,
                    }))
                  }
                >
                  <option value="lifetime">Lifetime</option>
                  <option value="monthly">Monthly</option>
                  <option value="two_months">Every 2 Months</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>

              {formData.type === "Candidate" && (
                <>
                  <div className="admin-plan-field">
                    <label>Mock Interviews Limit</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={formData.features.mockInterviewLimit}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          features: {
                            ...prev.features,
                            mockInterviewLimit: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>

                  <div className="admin-plan-field">
                    <label>Project Assignment Limit</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={formData.features.projectAssignmentLimit}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          features: {
                            ...prev.features,
                            projectAssignmentLimit: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>

                  <div className="admin-plan-field">
                    <label>Project Assignment Window (Days)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="Leave empty for no window"
                      value={formData.features.projectAssignmentWindowDays}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          features: {
                            ...prev.features,
                            projectAssignmentWindowDays: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>

                  <div className="admin-plan-field">
                    <label>Internship Duration (Days)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={formData.features.internshipDurationDays}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          features: {
                            ...prev.features,
                            internshipDurationDays: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>

                <div className="admin-plan-field">
  <label>Job Applications Limit (Total)</label>
  <input
    type="number"
    min="0"
    step="1"
    placeholder="Enter total applications allowed"
    disabled={formData.features.unlimitedJobApplications}
    value={formData.features.jobApplicationLimit}
    onChange={(e) =>
      setFormData((prev) => ({
        ...prev,
        features: {
          ...prev.features,
          jobApplicationLimit: e.target.value,
        },
      }))
    }
  />
</div>

                  <div className="admin-plan-field">
  <label>
    <input
      type="checkbox"
      checked={formData.features.unlimitedJobApplications}
      onChange={(e) =>
        setFormData((prev) => ({
          ...prev,
          features: {
            ...prev.features,
            unlimitedJobApplications: e.target.checked,
            jobApplicationLimit: "",
          },
        }))
      }
    />
    Unlimited Job Applications
  </label>
</div>

                  <div className="admin-plan-field">
                    <label>Weekly Competition Limit</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={formData.features.weeklyCompetitionLimit}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          features: {
                            ...prev.features,
                            weeklyCompetitionLimit: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>
                </>
              )}

              <div className="admin-plan-field">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        isActive: e.target.checked,
                      }))
                    }
                  />
                  Plan Active
                </label>
              </div>

              <div className="admin-plan-modal-footer">
                <button
                  type="button"
                  className="admin-plan-cancel-btn"
                  disabled={submitting}
                  onClick={closeFormModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="admin-plan-submit-btn"
                  disabled={submitting}
                >
                  {submitting
                    ? editingPlan
                      ? "Updating..."
                      : "Creating..."
                    : editingPlan
                      ? "Save Changes"
                      : "Create Plan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Plan Details Modal */}
      {viewingPlan && (
        <div
          className="admin-plan-modal-backdrop"
          onClick={() => setViewingPlan(null)}
        >
          <div
            className="admin-plan-modal admin-plan-details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="view-plan-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-plan-modal-header">
              <div>
                <p>PLAN DETAILS</p>
                <h2 id="view-plan-title">{viewingPlan.title}</h2>
              </div>

              <button
                type="button"
                className="admin-plan-modal-close"
                aria-label="Close modal"
                onClick={() => setViewingPlan(null)}
              >
                ×
              </button>
            </div>

            <div className="admin-plan-details-meta">
              <span
                className={`admin-plan-type type-${(
                  viewingPlan.type || ""
                ).toLowerCase()}`}
              >
                {viewingPlan.type}
              </span>
              <span className="admin-plan-meta-date">
                Created: {formatDate(viewingPlan.createdAt)}
              </span>
            </div>

            <div className="admin-plan-details-body">
              <p className="admin-plan-details-label">Description</p>
              <div className="admin-plan-details-text">
                {viewingPlan.detail || "No detail provided."}
              </div>

              <div className="admin-plan-view-grid">
                <div className="admin-plan-view-item">
                  <span>Price</span>
                 <strong>
  {viewingPlan.currency || "PKR"}{" "}
  {Number(viewingPlan.price || 0).toLocaleString("en-PK", {
    maximumFractionDigits: 0,
  })}
</strong>
                </div>

                <div className="admin-plan-view-item">
                  <span>Billing Interval</span>
                  <strong>
                    {{
                      lifetime: "Lifetime",
                      monthly: "Monthly",
                      two_months: "Every 2 Months",
                      yearly: "Yearly",
                    }[viewingPlan.billingInterval] ||
                      viewingPlan.billingInterval ||
                      "—"}
                  </strong>
                </div>

                <div className="admin-plan-view-item">
                  <span>Status</span>
                  <strong>
                    {viewingPlan.isActive === false ? "Inactive" : "Active"}
                  </strong>
                </div>
              </div>

              <div className="admin-plan-view-features">
                <h3>Plan Features</h3>

                {viewingPlan.type === "Companies" ? (
                  <>
                    <div className="admin-plan-view-feature">
                      <span>HHS Interviews (Recommended Candidates)</span>
                      <strong>
                        {viewingPlan.features?.companyInterviewLimit ?? 0}
                      </strong>
                    </div>

                    <div className="admin-plan-view-feature">
                      <span>Job Displays on Platform</span>
                      <strong>
                        {viewingPlan.features?.unlimitedJobDisplays
                          ? "Unlimited"
                          : (viewingPlan.features?.jobDisplayLimit ?? 0)}
                      </strong>
                    </div>

                    <div className="admin-plan-view-feature">
                      <span>Candidate Shortlisting Limit</span>
                      <strong>
                        {viewingPlan.features?.candidateShortlistLimit ?? 0}
                      </strong>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="admin-plan-view-feature">
                      <span>Mock Interviews</span>
                      <strong>
                        {viewingPlan.features?.mockInterviewLimit ?? 0}
                      </strong>
                    </div>

                    <div className="admin-plan-view-feature">
                      <span>Project Assignments</span>
                      <strong>
                        {viewingPlan.features?.projectAssignmentLimit ?? 0}
                      </strong>
                    </div>

                    <div className="admin-plan-view-feature">
                      <span>Project Assignment Window</span>
                      <strong>
                        {viewingPlan.features?.projectAssignmentWindowDays ==
                        null
                          ? "No time window"
                          : `${viewingPlan.features.projectAssignmentWindowDays} days`}
                      </strong>
                    </div>

                    <div className="admin-plan-view-feature">
                      <span>Internship Duration</span>
                      <strong>
                        {viewingPlan.features?.internshipDurationDays ?? 0} days
                      </strong>
                    </div>

                   <div className="admin-plan-view-feature">
  <span>Total Job Applications</span>
  <strong>
    {viewingPlan.features?.unlimitedJobApplications
      ? "Unlimited"
      : (viewingPlan.features?.jobApplicationLimit ??
        "Not specified")}
  </strong>
</div>

                    <div className="admin-plan-view-feature">
                      <span>Weekly Competition Limit</span>
                      <strong>
                        {viewingPlan.features?.weeklyCompetitionLimit ?? 0}
                      </strong>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="admin-plan-modal-footer">
              <button
                type="button"
                className="admin-plan-cancel-btn"
                onClick={() => setViewingPlan(null)}
              >
                Close
              </button>

              <button
                type="button"
                className="admin-plan-submit-btn"
                onClick={() => {
                  const target = viewingPlan;
                  setViewingPlan(null);
                  openEditModal(target);
                }}
              >
                Edit Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingPlan && (
        <div
          className="admin-plan-modal-backdrop"
          onClick={() => !deleting && setDeletingPlan(null)}
        >
          <div
            className="admin-plan-modal admin-plan-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-plan-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-plan-modal-header">
              <div>
                <p>CONFIRM DELETE</p>
                <h2 id="delete-plan-title">Delete Plan</h2>
              </div>

              <button
                type="button"
                className="admin-plan-modal-close"
                aria-label="Close modal"
                disabled={deleting}
                onClick={() => setDeletingPlan(null)}
              >
                ×
              </button>
            </div>

            <p className="admin-plan-delete-text">
              Are you sure you want to delete{" "}
              <strong>{deletingPlan.title}</strong>? This plan will be
              deactivated and will no longer be available for new subscriptions.
            </p>

            <div className="admin-plan-modal-footer">
              <button
                type="button"
                className="admin-plan-cancel-btn"
                disabled={deleting}
                onClick={() => setDeletingPlan(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="admin-plan-confirm-delete-btn"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? "Deleting..." : "Delete Plan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPlansPage;
