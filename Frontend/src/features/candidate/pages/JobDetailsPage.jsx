
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import ApplyJobModal from "../components/ApplyJobModal";

import { getCandidateJobDetails } from "../services/candidateJobService";

import "../styles/candidateJobs.css";

const JobDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;

    const fetchDetails = async () => {
      try {
        setLoading(true);
        setError("");

        const result = await getCandidateJobDetails(id);

        if (active) {
          setJob(result.data?.job || null);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Unable to load job details."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDetails();

    return () => {
      active = false;
    };
  }, [id]);

  const formatSalary = () => {
    const salary = job?.salary;

    if (!salary) return "Not specified";
    if (salary.isNegotiable) return "Negotiable";

    const currency = salary.currency || "PKR";
    const period = salary.period || "Monthly";

    if (salary.min == null && salary.max == null) {
      return "Not specified";
    }

    if (salary.min != null && salary.max != null) {
      return `${currency} ${salary.min.toLocaleString()} - ${salary.max.toLocaleString()} / ${period}`;
    }

    if (salary.min != null) {
      return `From ${currency} ${salary.min.toLocaleString()} / ${period}`;
    }

    return `Up to ${currency} ${salary.max.toLocaleString()} / ${period}`;
  };

  if (loading) {
    return (
      <div className="candidate-jobs-page jobs-state">
        Loading job details...
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="candidate-jobs-page jobs-state jobs-error-state">
        {error || "Job not found."}

        <button
          type="button"
          className="job-details-btn"
          onClick={() => navigate("/candidate/dashboard/jobs")}
        >
          Back to Jobs
        </button>
      </div>
    );
  }

  const companyName =
    job.company?.brandName ||
    job.company?.legalName ||
    "Company";

  const location = [
    job.location?.city,
    job.location?.country,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="candidate-jobs-page">
      <button
        type="button"
        className="jobs-back-btn"
        onClick={() => navigate("/candidate/dashboard/jobs")}
      >
        ← Back to Jobs
      </button>

      {successMessage && (
        <div className="jobs-success-message">
          {successMessage}
        </div>
      )}

      <section className="job-details-header">
        <div className="job-company-avatar job-details-avatar">
          {companyName.charAt(0).toUpperCase()}
        </div>

        <div className="job-details-title">
          <span className="candidate-page-eyebrow">
            JOB OPPORTUNITY
          </span>
          <h1>{job.title}</h1>
          <p>{companyName}</p>
          <span>{location || "Location not specified"}</span>
        </div>

        <button
          type="button"
          className="job-apply-btn"
          onClick={() => setSelectedJob(job)}
        >
          Apply Now
        </button>
      </section>

      <div className="job-details-layout">
        <main className="job-details-main">
          <section className="job-details-section">
            <h2>Job Description</h2>
            <p className="job-details-description">
              {job.description || "No description provided."}
            </p>
          </section>

          {job.responsibilities?.length > 0 && (
            <section className="job-details-section">
              <h2>Responsibilities</h2>
              <ul>
                {job.responsibilities.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </section>
          )}

          {job.requirements?.length > 0 && (
            <section className="job-details-section">
              <h2>Requirements</h2>
              <ul>
                {job.requirements.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </section>
          )}

          {job.requiredSkills?.length > 0 && (
            <section className="job-details-section">
              <h2>Required Skills</h2>
              <div className="job-card-skills">
                {job.requiredSkills.map((skill, index) => (
                  <span key={`${skill}-${index}`}>{skill}</span>
                ))}
              </div>
            </section>
          )}
        </main>

        <aside className="job-details-sidebar">
          <h2>Job Overview</h2>

          <div className="job-overview-item">
            <span>Employment Type</span>
            <strong>{job.employmentType}</strong>
          </div>

          <div className="job-overview-item">
            <span>Work Mode</span>
            <strong>{job.workMode}</strong>
          </div>

          <div className="job-overview-item">
            <span>Experience Level</span>
            <strong>{job.experienceLevel || "Not specified"}</strong>
          </div>

          <div className="job-overview-item">
            <span>Salary</span>
            <strong>{formatSalary()}</strong>
          </div>

          <div className="job-overview-item">
            <span>Location</span>
            <strong>{location || "Not specified"}</strong>
          </div>

          <div className="job-overview-item">
            <span>Application Deadline</span>
            <strong>
              {job.applicationDeadline
                ? new Date(job.applicationDeadline).toLocaleDateString()
                : "Not specified"}
            </strong>
          </div>

          <button
            type="button"
            className="job-apply-btn job-details-apply"
            onClick={() => setSelectedJob(job)}
          >
            Apply for this Job
          </button>
        </aside>
      </div>

      {selectedJob && (
        <ApplyJobModal
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
          onSuccess={() => {
            setSuccessMessage(
              "Your application has been submitted successfully."
            );
          }}
        />
      )}
    </div>
  );
};

export default JobDetailsPage;
