
import { useEffect, useState } from "react";

import { getMyApplications } from "../services/candidateApplicationService";

import "../styles/myApplications.css";

const MyApplicationsPage = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getMyApplications();

      setApplications(response.data?.applications || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load your applications."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusClass = (status) => {
    return (status || "Pending")
      .toLowerCase()
      .replace(/\s+/g, "-");
  };

  return (
    <div className="my-applications-page">
      <div className="my-applications-heading">
        <div>
          <span className="candidate-page-eyebrow">
            APPLICATION TRACKER
          </span>

          <h1>My Applications</h1>

          <p>
            Track your submitted job applications and review
            feedback shared by companies.
          </p>
        </div>

        <div className="applications-count">
          <strong>{applications.length}</strong>
          <span>Total Applications</span>
        </div>
      </div>

      {loading ? (
        <div className="applications-state">
          Loading your applications...
        </div>
      ) : error ? (
        <div className="applications-state applications-error">
          <p>{error}</p>

          <button onClick={fetchApplications} type="button">
            Try Again
          </button>
        </div>
      ) : applications.length === 0 ? (
        <div className="applications-state">
          <h3>No applications yet</h3>

          <p>
            Jobs you apply for will appear here.
          </p>
        </div>
      ) : (
        <div className="my-applications-list">
          {applications.map((application) => {
            const job = application.job || {};
            const company = application.company || {};
            const feedback = application.feedback || {};

            const companyName =
              company.brandName ||
              company.legalName ||
              "Company";

            return (
              <article
                className="my-application-card"
                key={application._id}
              >
                <div className="my-application-top">
                  <div>
                    <h2>{job.title || "Job no longer available"}</h2>

                    <p className="my-application-company">
                      {companyName}
                    </p>
                  </div>

                  <span
                    className={`application-status ${getStatusClass(
                      application.status
                    )}`}
                  >
                    {application.status || "Pending"}
                  </span>
                </div>

                <div className="my-application-meta">
                  <div>
                    <span>Employment Type</span>
                    <strong>{job.employmentType || "Not specified"}</strong>
                  </div>

                  <div>
                    <span>Work Mode</span>
                    <strong>{job.workMode || "Not specified"}</strong>
                  </div>

                  <div>
                    <span>Applied On</span>
                    <strong>{formatDate(application.createdAt)}</strong>
                  </div>

                  <div>
                    <span>Last Status Update</span>
                    <strong>
                      {formatDate(application.statusUpdatedAt)}
                    </strong>
                  </div>
                </div>

                <div className="company-feedback">
                  <h3>Company Feedback</h3>

                  {feedback.message ? (
                    <div className="company-feedback-content">
                      <p>{feedback.message}</p>

                      {feedback.updatedAt && (
                        <span>
                          Updated on {formatDate(feedback.updatedAt)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="no-feedback">
                      The company has not shared feedback yet.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyApplicationsPage;
