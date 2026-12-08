
import { useEffect, useState } from "react";

import CandidateSectionPage from "../components/CandidateSectionPage";

import {
  getMyProjects,
  createMyProject,
  updateMyProject,
  deleteMyProject,
} from "../services/candidateProjectService";

function CandidateProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
const [showDeleteModal, setShowDeleteModal] = useState(false);
const [projectToDelete, setProjectToDelete] = useState(null);
const [deleting, setDeleting] = useState(false);
  const initialForm = {
    title: "",
    description: "",
    technologies: "",
    githubUrl: "",
    liveDemoUrl: "",
    role: "",
    completionDate: "",
    status: "Completed",
    featured: false,
  };

  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getMyProjects();
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load projects.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (project) => {
    setEditingId(project._id);

    setFormData({
      title: project.title || "",
      description: project.description || "",
      technologies: project.technologies?.join(", ") || "",
      githubUrl: project.githubUrl || "",
      liveDemoUrl: project.liveDemoUrl || "",
      role: project.role || "",
      completionDate: project.completionDate
        ? project.completionDate.slice(0, 10)
        : "",
      status: project.status || "Completed",
      featured: project.featured || false,
    });

    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = {
        ...formData,
        technologies: formData.technologies
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        completionDate: formData.completionDate || null,
      };

      if (editingId) {
        await updateMyProject(editingId, payload);
      } else {
        await createMyProject(payload);
      }

      resetForm();
      await loadProjects();
    } catch (err) {
      setError(err.message || "Unable to save project.");
    } finally {
      setSaving(false);
    }
  };

 const handleDelete = (project) => {
  setProjectToDelete(project);
  setShowDeleteModal(true);
};

const confirmDelete = async () => {
  if (!projectToDelete) return;

  try {
    setDeleting(true);

    await deleteMyProject(projectToDelete._id);

    setProjects((prev) =>
      prev.filter((item) => item._id !== projectToDelete._id)
    );

    setShowDeleteModal(false);
    setProjectToDelete(null);
  } catch (error) {
    alert(error.message || "Failed to delete project.");
  } finally {
    setDeleting(false);
  }
};

  return (
    <CandidateSectionPage
      title="My Projects"
      description="View and manage your personal portfolio projects."
    >
{showDeleteModal && (
  <div
    className="candidate-delete-overlay"
    onClick={() => {
      if (!deleting) {
        setShowDeleteModal(false);
        setProjectToDelete(null);
      }
    }}
  >
    <div
      className="candidate-delete-modal"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="candidate-delete-icon">
        <span>!</span>
      </div>

      <h3>Delete Project?</h3>

      <p>
        Are you sure you want to delete
        <strong> {projectToDelete?.title}</strong>?
        This action cannot be undone.
      </p>

      <div className="candidate-delete-actions">
        <button
          type="button"
          className="candidate-delete-cancel"
          disabled={deleting}
          onClick={() => {
            setShowDeleteModal(false);
            setProjectToDelete(null);
          }}
        >
          Cancel
        </button>

        <button
          type="button"
          className="candidate-delete-confirm"
          disabled={deleting}
          onClick={confirmDelete}
        >
          {deleting ? "Deleting..." : "Delete Project"}
        </button>
      </div>
    </div>
  </div>
)}

      <div className="candidate-section-panel">

        <div className="candidate-section-panel-heading">
          <div>
            <h3>Personal Projects</h3>
            <p>
              Projects added to your candidate portfolio.
            </p>
          </div>

          <button
            type="button"
            className="candidate-primary-btn candidate-project-add-btn"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            + Add Project
          </button>
        </div>

        {error && (
          <div className="candidate-project-error">
            {error}
          </div>
        )}

        {showForm && (
          <form
            className="candidate-project-form"
            onSubmit={handleSubmit}
          >
            <div className="candidate-project-form-heading">
              <h3>
                {editingId ? "Edit Project" : "Add New Project"}
              </h3>

              <button
                type="button"
                onClick={resetForm}
                className="candidate-project-close-btn"
              >
                ×
              </button>
            </div>

            <div className="candidate-project-form-grid">

              <div className="candidate-project-field">
                <label>Project Title *</label>
                <input
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. Job Portal"
                  maxLength={120}
                  required
                />
              </div>

              <div className="candidate-project-field">
                <label>Your Role</label>
                <input
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  placeholder="e.g. MERN Stack Developer"
                  maxLength={100}
                />
              </div>

              <div className="candidate-project-field full-width">
                <label>Description *</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe your project..."
                  maxLength={2000}
                  rows={5}
                  required
                />
              </div>

              <div className="candidate-project-field full-width">
                <label>Technologies</label>
                <input
                  name="technologies"
                  value={formData.technologies}
                  onChange={handleChange}
                  placeholder="React, Node.js, MongoDB"
                />
                <small>Separate technologies with commas.</small>
              </div>

              <div className="candidate-project-field">
                <label>GitHub Repository URL</label>
                <input
                  type="url"
                  name="githubUrl"
                  value={formData.githubUrl}
                  onChange={handleChange}
                  placeholder="https://github.com/..."
                />
              </div>

              <div className="candidate-project-field">
                <label>Live Demo URL</label>
                <input
                  type="url"
                  name="liveDemoUrl"
                  value={formData.liveDemoUrl}
                  onChange={handleChange}
                  placeholder="https://..."
                />
              </div>

              <div className="candidate-project-field">
                <label>Completion Date</label>
                <input
                  type="date"
                  name="completionDate"
                  value={formData.completionDate}
                  onChange={handleChange}
                />
              </div>

              <div className="candidate-project-field">
                <label>Project Status</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                >
                  <option value="Completed">Completed</option>
                  <option value="In Progress">In Progress</option>
                </select>
              </div>

              <label className="candidate-project-featured">
                <input
                  type="checkbox"
                  name="featured"
                  checked={formData.featured}
                  onChange={handleChange}
                />
                Feature this project in my portfolio
              </label>

            </div>

            <div className="candidate-project-form-actions">
              <button
                type="button"
                className="candidate-project-cancel-btn"
                onClick={resetForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="candidate-project-save-btn"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Project"
                    : "Save Project"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="candidate-empty-state">
            <h3>Loading projects...</h3>
          </div>
        ) : projects.length === 0 ? (
          <div className="candidate-empty-state">
            <span className="candidate-empty-icon">▧</span>
            <h3>No projects to display yet</h3>
            <p>
              Add your first personal project to showcase
              your skills and work.
            </p>
          </div>
        ) : (
          <div className="candidate-project-cards">
            {projects.map((project) => (
              <article
                className="candidate-personal-project-card"
                key={project._id}
              >
                <div className="candidate-personal-project-top">
                  <div>
                    <h3>{project.title}</h3>
                    {project.featured && (
                      <span className="candidate-project-featured-badge">
                        ★ Featured
                      </span>
                    )}
                  </div>

                  <span className="candidate-project-status-badge">
                    {project.status}
                  </span>
                </div>

                <p className="candidate-personal-project-description">
                  {project.description}
                </p>

                {project.role && (
                  <p className="candidate-personal-project-role">
                    Role: {project.role}
                  </p>
                )}

                <div className="candidate-personal-project-tech">
                  {project.technologies?.map((tech, index) => (
                    <span key={`${tech}-${index}`}>
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="candidate-personal-project-links">
                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      GitHub ↗
                    </a>
                  )}

                  {project.liveDemoUrl && (
                    <a
                      href={project.liveDemoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Live Demo ↗
                    </a>
                  )}
                </div>

                <div className="candidate-personal-project-actions">
                  <button
                    type="button"
                    onClick={() => handleEdit(project)}
                  >
                    Edit
                  </button>

                  <button
  type="button"
  className="candidate-project-delete-btn"
  onClick={() => handleDelete(project)}
>
  Delete
</button>
                </div>
              </article>
            ))}
          </div>
        )}

      </div>
    </CandidateSectionPage>
  );
}

export default CandidateProjectsPage;
