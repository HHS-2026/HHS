import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ROUTES } from "../../../../routes";
import { getMyJobs,publishJob} from "../services/companyJobService";
import "./CompanyJobsPage.css";

function CompanyJobsPage() {
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);
  const [publishing, setPublishing] = useState(false);


  useEffect(() => {
    const fetchJobs = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getMyJobs();
        setJobs(response.data?.jobs || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load your jobs. Please try again.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, []);

  const publishedJobs = jobs.filter((job) => job.status === "Published");

  const draftJobs = jobs.filter((job) => job.status === "Draft");

  const closedJobs = jobs.filter((job) => job.status === "Closed");

  const handlePublishJob = async () => {
  if (!selectedJob) return;

  try {
    setPublishing(true);
    setError("");

    await publishJob(selectedJob._id);

    const response = await getMyJobs();
    const updatedJobs = response.data?.jobs || [];

    setJobs(updatedJobs);

    const updatedJob = updatedJobs.find(
      (job) => job._id === selectedJob._id
    );

    setSelectedJob(updatedJob || null);
  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Unable to publish this job. Please try again."
    );
  } finally {
    setPublishing(false);
  }
};

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "Published":
        return "published";

      case "Draft":
        return "draft";

      case "Closed":
        return "closed";

      default:
        return "";
    }
  };

  return (
    <main className="company-jobs-page">
      <div className="company-jobs-container">
        {/* Page Header */}
        <header className="company-jobs-header">
          <div>
            <span className="company-jobs-eyebrow">COMPANY DASHBOARD</span>

            <h1>My Jobs</h1>

            <p>Manage your job postings and track their current status.</p>
          </div>

          <button
            type="button"
            className="create-job-btn"
            onClick={() => navigate(ROUTES.companyCreateJob)}
          >
            <span>+</span>
            Create New Job
          </button>
        </header>

        {/* Error Message */}
        {error && <div className="company-jobs-error">{error}</div>}

        {/* Statistics */}
        <section className="jobs-stats-grid">
          <div className="job-stat-card">
            <span className="job-stat-label">Total Jobs</span>
            <h2>{jobs.length}</h2>
            <span className="job-stat-description">All your job postings</span>
          </div>

          <div className="job-stat-card">
            <span className="job-stat-label">Published</span>
            <h2>{publishedJobs.length}</h2>
            <span className="job-stat-description">
              Currently published jobs
            </span>
          </div>

          <div className="job-stat-card">
            <span className="job-stat-label">Drafts</span>
            <h2>{draftJobs.length}</h2>
            <span className="job-stat-description">Jobs saved as drafts</span>
          </div>

          <div className="job-stat-card">
            <span className="job-stat-label">Closed</span>
            <h2>{closedJobs.length}</h2>
            <span className="job-stat-description">Closed job postings</span>
          </div>
        </section>

        {/* Jobs Listing */}
        <section className="company-jobs-section">
          <div className="jobs-section-header">
            <div>
              <h2>Your Job Postings</h2>
              <p>View and manage all jobs created by your company.</p>
            </div>

            <span className="jobs-count">{jobs.length} Jobs</span>
          </div>

          {loading ? (
            <div className="jobs-loading">Loading your jobs...</div>
          ) : jobs.length === 0 ? (
            <div className="jobs-empty-state">
              <div className="jobs-empty-icon">+</div>

              <h3>No Jobs Posted Yet</h3>

              <p>
                You haven't created any job postings. Start by creating your
                first job.
              </p>

              <button
                type="button"
                className="create-job-btn"
                onClick={() => navigate(ROUTES.companyCreateJob)}
              >
                Create Your First Job
              </button>
            </div>
          ) : (
            <div className="jobs-table-wrapper">
              <table className="company-jobs-table">
                <thead>
                  <tr>
                    <th>Job Title</th>
                    <th>Employment</th>
                    <th>Work Mode</th>
                    <th>Created</th>
                    <th>Deadline</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {jobs.map((job) => (
                    <tr key={job._id}>
                      <td>
                        <div className="job-title-cell">
                          <strong>{job.title}</strong>

                          <span>
                            {job.location?.city || "Location not specified"}
                          </span>
                        </div>
                      </td>

                      <td>{job.employmentType}</td>

                      <td>{job.workMode}</td>

                      <td>{formatDate(job.createdAt)}</td>

                      <td>{formatDate(job.applicationDeadline)}</td>

                      <td>
                        <span
                          className={`job-status ${getStatusClass(job.status)}`}
                        >
                          {job.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="job-action-btn"
                          onClick={() => setSelectedJob(job)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {selectedJob && (
          <div className="job-modal-overlay">
            <div className="job-modal">
              <div className="job-modal-header">
                <div>
                  <span>JOB DETAILS</span>
                  <h2>{selectedJob.title}</h2>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedJob(null)}
                  className="job-modal-close"
                >
                  ×
                </button>
              </div>

              <div className="job-modal-content">
                <p>
                  <strong>Status:</strong> {selectedJob.status}
                </p>
                <p>
                  <strong>Location:</strong> {selectedJob.location?.city},{" "}
                  {selectedJob.location?.country}
                </p>
                <p>
                  <strong>Employment:</strong> {selectedJob.employmentType}
                </p>
                <p>
                  <strong>Work Mode:</strong> {selectedJob.workMode}
                </p>
                <p>
                  <strong>Experience:</strong> {selectedJob.experienceLevel}
                </p>

                <h3>Description</h3>
                <p>{selectedJob.description || "No description provided."}</p>

                <h3>Responsibilities</h3>
                <ul>
                  {selectedJob.responsibilities?.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>

                <h3>Requirements</h3>
                <ul>
                  {selectedJob.requirements?.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>

                <h3>Required Skills</h3>
                <p>
                  {selectedJob.requiredSkills?.join(", ") || "Not specified"}
                </p>

                <h3>Salary</h3>
                <p>
                  {selectedJob.salary?.isNegotiable
                    ? "Negotiable"
                    : `${selectedJob.salary?.currency || "PKR"} ${selectedJob.salary?.min ?? "—"} - ${selectedJob.salary?.max ?? "—"} / ${selectedJob.salary?.period || "Monthly"}`}
                </p>
              </div>

              {selectedJob.status === "Draft" && (
  <div className="job-modal-footer">
    <button
      type="button"
      className="job-cancel-btn"
      onClick={() => setSelectedJob(null)}
      disabled={publishing}
    >
      Cancel
    </button>

    <button
      type="button"
      className="job-publish-btn"
      onClick={handlePublishJob}
      disabled={publishing}
    >
      {publishing ? "Publishing..." : "Publish Job"}
    </button>
  </div>
)}

            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default CompanyJobsPage;
