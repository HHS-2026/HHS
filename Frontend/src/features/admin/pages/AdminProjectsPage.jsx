import { useCallback, useEffect, useMemo, useState } from "react";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import {
  getAllProjects,
  createProject,
  updateProject,
  deleteProject,
} from "../services/adminService";

import "./AdminProjectsPage.css";

const PROJECT_LEVELS = ["Junior", "Intermediate", "Senior"];
const PROJECT_TYPES = ["AI Engineer", "Backend", "Frontend", "Full Stack"];
const PROJECT_NAME_MIN = 3;
const PROJECT_NAME_MAX = 50;

const INITIAL_FORM = {
  name: "",
  description: "",
  features: "",
  level: "Junior",
  type: "AI Engineer",
};

const getDisplayType = (project) =>
  PROJECT_TYPES.includes(project?.type)
    ? project.type
    : project?.subType || project?.type || "—";

function AdminProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [stats, setStats] = useState({
    totalProjects: 0,
    juniorProjects: 0,
    intermediateProjects: 0,
    seniorProjects: 0,
  });

  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  // Add / Edit Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [viewingProject, setViewingProject] = useState(null);

  // Delete Modal state
  const [deletingProject, setDeletingProject] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAllProjects();
      setProjects(response.data || []);

      if (response.stats) {
        setStats(response.stats);
      } else {
        const list = response.data || [];
        setStats({
          totalProjects: list.length,
          juniorProjects: list.filter((p) => p.level === "Junior").length,
          intermediateProjects: list.filter((p) => p.level === "Intermediate")
            .length,
          seniorProjects: list.filter((p) => p.level === "Senior").length,
        });
      }
    } catch (err) {
      setError(err.message || "Unable to load projects.");
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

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
        if (viewingProject) setViewingProject(null);
        if (deletingProject && !deleting) setDeletingProject(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFormOpen, submitting, viewingProject, deletingProject, deleting]);

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();

    return projects.filter((project) => {
      const displayType = getDisplayType(project);

      const matchesSearch =
        !query ||
        (project.name || "").toLowerCase().includes(query) ||
        (project.description || "").toLowerCase().includes(query) ||
        (project.features || "").toLowerCase().includes(query) ||
        (project.level || "").toLowerCase().includes(query) ||
        displayType.toLowerCase().includes(query);

      const matchesLevel =
        levelFilter === "All" || project.level === levelFilter;

      const matchesType = typeFilter === "All" || displayType === typeFilter;

      return matchesSearch && matchesLevel && matchesType;
    });
  }, [projects, search, levelFilter, typeFilter]);

  const openAddModal = () => {
    setEditingProject(null);
    setFormData(INITIAL_FORM);
    setFormError("");
    setIsFormOpen(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);
    const displayType = getDisplayType(project);

    setFormData({
      name: project.name || "",
      description: project.description || "",
      features: project.features || "",
      level: PROJECT_LEVELS.includes(project.level) ? project.level : "Junior",
      type: PROJECT_TYPES.includes(displayType) ? displayType : "AI Engineer",
    });
    setFormError("");
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    setIsFormOpen(false);
    setEditingProject(null);
    setFormError("");
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      setFormError("Project name is required.");
      return;
    }

    if (trimmedName.length < PROJECT_NAME_MIN) {
      setFormError(
        `Project name must be at least ${PROJECT_NAME_MIN} characters.`
      );
      return;
    }

    if (trimmedName.length > PROJECT_NAME_MAX) {
      setFormError(
        `Project name cannot exceed ${PROJECT_NAME_MAX} characters.`
      );
      return;
    }

    const trimmedDescription = formData.description.trim();
    if (!trimmedDescription) {
      setFormError("Project description is required.");
      return;
    }

    const payload = {
      name: trimmedName,
      description: trimmedDescription,
      features: (formData.features || "").trim(),
      level: formData.level,
      type: formData.type,
    };

    try {
      setSubmitting(true);

      if (editingProject) {
        await updateProject(editingProject._id, payload);
        setFeedback({
          type: "success",
          message: `Project "${trimmedName}" updated successfully.`,
        });
      } else {
        await createProject(payload);
        setFeedback({
          type: "success",
          message: `Project "${trimmedName}" added successfully.`,
        });
      }

      closeFormModal();
      await fetchProjects();
    } catch (err) {
      setFormError(err.message || "Unable to save project.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingProject) return;

    try {
      setDeleting(true);
      await deleteProject(deletingProject._id);
      setFeedback({
        type: "success",
        message: `Project "${deletingProject.name}" deleted successfully.`,
      });
      setDeletingProject(null);
      await fetchProjects();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "Unable to delete project.",
      });
      setDeletingProject(null);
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

        <div className="admin-dashboard admin-projects-page">
          {/* Page Heading */}
          <div className="admin-page-heading">
            <div>
              <p>PROJECT MANAGEMENT</p>
              <h1>Projects</h1>
              <span>Create, organize, and manage role-based projects.</span>
            </div>

            <button
              type="button"
              className="admin-project-add-btn"
              onClick={openAddModal}
            >
              + Add Project
            </button>
          </div>

          {/* Statistics */}
          <div className="admin-stats-grid">
            <div className="admin-stat-card">
              <p>Total Projects</p>
              <h2>{stats.totalProjects}</h2>
              <span>All configured projects</span>
            </div>

            <div className="admin-stat-card">
              <p>Junior Level</p>
              <h2>{stats.juniorProjects}</h2>
              <span>Entry-level projects</span>
            </div>

            <div className="admin-stat-card">
              <p>Intermediate Level</p>
              <h2>{stats.intermediateProjects}</h2>
              <span>Mid-level projects</span>
            </div>

            <div className="admin-stat-card">
              <p>Senior Level</p>
              <h2>{stats.seniorProjects}</h2>
              <span>Advanced-level projects</span>
            </div>
          </div>

          {/* Feedback Banner */}
          {feedback.message && (
            <div
              role="status"
              className={`admin-project-feedback feedback-${feedback.type}`}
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

          {/* Project Records */}
          <section className="admin-project-section">
            <div className="admin-section-heading">
              <h2>All Projects</h2>
              <span>
                {filteredProjects.length}{" "}
                {filteredProjects.length === 1 ? "project" : "projects"}
              </span>
            </div>

            {/* Search and Filters */}
            <div className="admin-project-toolbar">
              <input
                type="text"
                placeholder="Search by project name, description, level or type..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <div className="admin-project-filters">
                <select
                  aria-label="Filter by level"
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value)}
                >
                  <option value="All">All Levels</option>
                  {PROJECT_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                >
                  <option value="All">All Types</option>
                  {PROJECT_TYPES.map((typeOption) => (
                    <option key={typeOption} value={typeOption}>
                      {typeOption}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Projects Table */}
            <div className="admin-project-table-wrapper">
              <table className="admin-project-table">
                <thead>
                  <tr>
                    <th>Project Name</th>
                    <th>Level</th>
                    <th>Type</th>
                    <th>Created Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="5" className="admin-empty-state">
                        Loading projects...
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan="5" className="admin-empty-state">
                        {error}
                      </td>
                    </tr>
                  ) : filteredProjects.length > 0 ? (
                    filteredProjects.map((project) => (
                      <tr key={project._id}>
                        <td>
                          <div className="admin-project-name" title={project.name}>
                            <strong>{project.name}</strong>
                            <span
                              className="admin-project-desc-preview"
                              title={project.description || "No description"}
                            >
                              {project.description || "No description added"}
                            </span>
                          </div>
                        </td>

                        <td>
                          <span
                            className={`admin-project-level level-${(
                              project.level || ""
                            ).toLowerCase()}`}
                          >
                            {project.level}
                          </span>
                        </td>

                        <td>
                          <span className="admin-project-type-badge">
                            {getDisplayType(project)}
                          </span>
                        </td>

                        <td>{formatDate(project.createdAt)}</td>

                        <td>
                          <div className="admin-project-actions">
                            <button
                              type="button"
                              className="admin-project-view-btn"
                              onClick={() => setViewingProject(project)}
                            >
                              View
                            </button>

                            <button
                              type="button"
                              className="admin-project-edit-btn"
                              onClick={() => openEditModal(project)}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="admin-project-delete-btn"
                              onClick={() => setDeletingProject(project)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="admin-empty-state">
                        No projects found. Click "+ Add Project" to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      {isFormOpen && (
        <div
          className="admin-project-modal-backdrop"
          onClick={() => !submitting && closeFormModal()}
        >
          <div
            className="admin-project-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-project-modal-header">
              <div>
                <p>PROJECT MANAGEMENT</p>
                <h2 id="project-modal-title">
                  {editingProject ? "Edit Project" : "Add New Project"}
                </h2>
              </div>

              <button
                type="button"
                className="admin-project-modal-close"
                aria-label="Close modal"
                disabled={submitting}
                onClick={closeFormModal}
              >
                ×
              </button>
            </div>

            <form className="admin-project-form" onSubmit={handleFormSubmit}>
              {formError && (
                <div className="admin-project-form-error">{formError}</div>
              )}

              <div className="admin-project-field">
                <div className="admin-project-label-row">
                  <label htmlFor="project-name">Project Name</label>
                  <span
                    className={`admin-project-char-count ${
                      formData.name.length >= PROJECT_NAME_MAX ? "at-limit" : ""
                    }`}
                  >
                    {formData.name.length} / {PROJECT_NAME_MAX}
                  </span>
                </div>
                <input
                  id="project-name"
                  type="text"
                  placeholder="e.g. AI Resume Screener"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      name: e.target.value.slice(0, PROJECT_NAME_MAX),
                    }))
                  }
                  minLength={PROJECT_NAME_MIN}
                  maxLength={PROJECT_NAME_MAX}
                  autoFocus
                  required
                />
              </div>

              <div className="admin-project-field">
                <label htmlFor="project-level">Level</label>
                <select
                  id="project-level"
                  value={formData.level}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, level: e.target.value }))
                  }
                  required
                >
                  {PROJECT_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>

              <div className="admin-project-field">
                <label htmlFor="project-type">Type</label>
                <select
                  id="project-type"
                  value={formData.type}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, type: e.target.value }))
                  }
                  required
                >
                  {PROJECT_TYPES.map((typeOption) => (
                    <option key={typeOption} value={typeOption}>
                      {typeOption}
                    </option>
                  ))}
                </select>
              </div>

              <div className="admin-project-field">
                <label htmlFor="project-description">Description</label>
                <textarea
                  id="project-description"
                  rows={4}
                  placeholder="Describe the project scope, goals, tech stack, and key deliverables..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div className="admin-project-field">
                <label htmlFor="project-features">Optional Features</label>
                <textarea
                  id="project-features"
                  rows={4}
                  placeholder="List extra features for this project..."
                  value={formData.features}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      features: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="admin-project-modal-footer">
                <button
                  type="button"
                  className="admin-project-cancel-btn"
                  disabled={submitting}
                  onClick={closeFormModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="admin-project-submit-btn"
                  disabled={submitting}
                >
                  {submitting
                    ? editingProject
                      ? "Updating..."
                      : "Creating..."
                    : editingProject
                    ? "Save Changes"
                    : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Project Details Modal */}
      {viewingProject && (
        <div
          className="admin-project-modal-backdrop"
          onClick={() => setViewingProject(null)}
        >
          <div
            className="admin-project-modal admin-project-details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="view-project-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-project-modal-header">
              <div>
                <p>PROJECT DETAILS</p>
                <h2 id="view-project-title">{viewingProject.name}</h2>
              </div>

              <button
                type="button"
                className="admin-project-modal-close"
                aria-label="Close modal"
                onClick={() => setViewingProject(null)}
              >
                ×
              </button>
            </div>

            <div className="admin-project-details-meta">
              <span
                className={`admin-project-level level-${(
                  viewingProject.level || ""
                ).toLowerCase()}`}
              >
                {viewingProject.level}
              </span>
              <span className="admin-project-type-badge">
                {getDisplayType(viewingProject)}
              </span>
              <span className="admin-project-meta-date">
                Created: {formatDate(viewingProject.createdAt)}
              </span>
            </div>

            <div className="admin-project-details-body">
              <p className="admin-project-details-label">Description</p>
              <div className="admin-project-details-description">
                {viewingProject.description || "No description provided."}
              </div>
            </div>

            {viewingProject.features && (
              <div className="admin-project-details-body">
                <p className="admin-project-details-label">Optional Features</p>
                <div className="admin-project-details-description">
                  {viewingProject.features}
                </div>
              </div>
            )}

            <div className="admin-project-modal-footer">
              <button
                type="button"
                className="admin-project-cancel-btn"
                onClick={() => setViewingProject(null)}
              >
                Close
              </button>

              <button
                type="button"
                className="admin-project-submit-btn"
                onClick={() => {
                  const target = viewingProject;
                  setViewingProject(null);
                  openEditModal(target);
                }}
              >
                Edit Project
              </button>
            </div>
          </div>
        </div>
      )}

      {deletingProject && (
        <div
          className="admin-project-modal-backdrop"
          onClick={() => !deleting && setDeletingProject(null)}
        >
          <div
            className="admin-project-modal admin-project-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-project-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-project-modal-header">
              <div>
                <p>CONFIRM DELETE</p>
                <h2 id="delete-project-title">Delete Project</h2>
              </div>

              <button
                type="button"
                className="admin-project-modal-close"
                aria-label="Close modal"
                disabled={deleting}
                onClick={() => setDeletingProject(null)}
              >
                ×
              </button>
            </div>

            <p className="admin-project-delete-text">
              Are you sure you want to delete{" "}
              <strong>{deletingProject.name}</strong>? This action cannot be
              undone.
            </p>

            <div className="admin-project-modal-footer">
              <button
                type="button"
                className="admin-project-cancel-btn"
                disabled={deleting}
                onClick={() => setDeletingProject(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="admin-project-confirm-delete-btn"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? "Deleting..." : "Delete Project"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminProjectsPage;
