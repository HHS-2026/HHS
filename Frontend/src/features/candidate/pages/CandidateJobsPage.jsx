
import { useEffect, useState } from "react";

import JobCard from "../components/JobCard";
import ApplyJobModal from "../components/ApplyJobModal";

import { getCandidateJobs } from "../services/candidateJobService";

import "../styles/candidateJobs.css";

const CandidateJobsPage = () => {
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [employmentType, setEmploymentType] = useState("");
  const [workMode, setWorkMode] = useState("");

  const [selectedJob, setSelectedJob] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchJobs = async (page = 1) => {
    try {
      setLoading(true);
      setError("");

      const result = await getCandidateJobs({
        page,
        limit: 10,
        search: search.trim(),
        location: location.trim(),
        employmentType,
        workMode,
      });

      setJobs(result.data?.jobs || []);

      setPagination(
        result.data?.pagination || {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load jobs."
      );

      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs(1);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchJobs(1);
  };

  const handleReset = () => {
    setSearch("");
    setLocation("");
    setEmploymentType("");
    setWorkMode("");

    setTimeout(() => {
      // Fetch using cleared filters
      getCandidateJobs({
        page: 1,
        limit: 10,
      })
        .then((result) => {
          setJobs(result.data?.jobs || []);
          setPagination(
            result.data?.pagination || {
              total: 0,
              page: 1,
              limit: 10,
              totalPages: 1,
            }
          );
          setError("");
        })
        .catch((err) => {
          setError(
            err.response?.data?.message || "Unable to load jobs."
          );
        })
        .finally(() => setLoading(false));
    }, 0);
  };

  const handlePageChange = (page) => {
    fetchJobs(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleApplySuccess = () => {
    setSuccessMessage("Your application has been submitted successfully.");

    window.setTimeout(() => {
      setSuccessMessage("");
    }, 5000);
  };

  return (
    <div className="candidate-jobs-page">
      <div className="candidate-jobs-heading">
        <div>
          <span className="candidate-page-eyebrow">
            CAREER OPPORTUNITIES
          </span>
          <h1>Find Your Next Opportunity</h1>
          <p>
            Explore published jobs from companies and find a role
            that matches your skills.
          </p>
        </div>

        <div className="jobs-count">
          <strong>{pagination.total}</strong>
          <span>Available Jobs</span>
        </div>
      </div>

      {successMessage && (
        <div className="jobs-success-message">
          {successMessage}
        </div>
      )}

      <form className="jobs-filter-panel" onSubmit={handleSearch}>
        <div className="jobs-filter-field jobs-search-field">
          <label htmlFor="jobSearch">Search jobs</label>
          <input
            id="jobSearch"
            type="text"
            placeholder="Job title, skills or keywords"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="jobs-filter-field">
          <label htmlFor="jobLocation">Location</label>
          <input
            id="jobLocation"
            type="text"
            placeholder="City or country"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>

        <div className="jobs-filter-field">
          <label htmlFor="employmentType">Employment Type</label>
          <select
            id="employmentType"
            value={employmentType}
            onChange={(e) => setEmploymentType(e.target.value)}
          >
            <option value="">All Types</option>
            <option value="Full-time">Full-time</option>
            <option value="Part-time">Part-time</option>
            <option value="Contract">Contract</option>
            <option value="Internship">Internship</option>
            <option value="Freelance">Freelance</option>
          </select>
        </div>

        <div className="jobs-filter-field">
          <label htmlFor="workMode">Work Mode</label>
          <select
            id="workMode"
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value)}
          >
            <option value="">All Modes</option>
            <option value="On-site">On-site</option>
            <option value="Remote">Remote</option>
            <option value="Hybrid">Hybrid</option>
          </select>
        </div>

        <div className="jobs-filter-actions">
          <button type="submit" className="job-apply-btn">
            Search
          </button>

          <button
            type="button"
            className="jobs-reset-btn"
            onClick={handleReset}
          >
            Reset
          </button>
        </div>
      </form>

      <div className="jobs-results-heading">
        <h2>Latest Jobs</h2>
        <span>{pagination.total} results found</span>
      </div>

      {loading ? (
        <div className="jobs-state">
          Loading available jobs...
        </div>
      ) : error ? (
        <div className="jobs-state jobs-error-state">
          {error}
          <button
            type="button"
            className="job-details-btn"
            onClick={() => fetchJobs(pagination.page)}
          >
            Try Again
          </button>
        </div>
      ) : jobs.length === 0 ? (
        <div className="jobs-state">
          <h3>No jobs found</h3>
          <p>
            Try changing your search keywords or filters.
          </p>
        </div>
      ) : (
        <>
          <div className="candidate-jobs-grid">
            {jobs.map((job) => (
              <JobCard
                key={job._id}
                job={job}
                onApply={setSelectedJob}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="jobs-pagination">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => handlePageChange(pagination.page - 1)}
              >
                Previous
              </button>

              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>

              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => handlePageChange(pagination.page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {selectedJob && (
        <ApplyJobModal
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
          onSuccess={handleApplySuccess}
        />
      )}
    </div>
  );
};

export default CandidateJobsPage;
