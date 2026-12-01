
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import { getJobById } from "../services/adminService";

import "./AdminJobDetailsPage.css";

function AdminJobDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchJobDetails = async () => {
      try {
        setLoading(true);
        setError("");

        const result = await getJobById(id);

        if (isMounted) {
          setJob(result.data || null);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to fetch job details.");
          setJob(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchJobDetails();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const formatDate = (date) => {
    if (!date) return "Not specified";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not specified";
    }

    return parsedDate.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getCompanyName = (company) => {
    return (
      company?.brandName ||
      company?.legalName ||
      "Company not available"
    );
  };

  const getLocation = (location) => {
    if (!location) return "Not specified";

    return [location.city, location.country]
      .filter(Boolean)
      .join(", ") || "Not specified";
  };

  const getSalary = (salary) => {
    if (!salary) return "Not specified";

    if (salary.isNegotiable) return "Negotiable";

    const { min, max, currency, period } = salary;

    if (min == null && max == null) return "Not specified";

    const formatAmount = (amount) =>
      Number(amount).toLocaleString("en-PK");

    let amount = "";

    if (min != null && max != null) {
      amount = `${formatAmount(min)} - ${formatAmount(max)}`;
    } else if (min != null) {
      amount = `From ${formatAmount(min)}`;
    } else {
      amount = `Up to ${formatAmount(max)}`;
    }

    return `${currency || "PKR"} ${amount} / ${period || "Monthly"}`;
  };

  const company = job?.company;

  return (
    <div className="admin-dashboard admin-job-details-page">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        {loading ? (
          <div className="job-details-not-found">
            <h2>Loading Job Details...</h2>
            <p>Please wait while job information is being fetched.</p>
          </div>
        ) : error || !job ? (
          <div className="job-details-not-found">
            <h2>{error ? "Unable to Load Job" : "Job Not Found"}</h2>
            <p>{error || "The requested job could not be found."}</p>

            <button onClick={() => navigate("/admin/jobs")}>
              Back to Jobs
            </button>
          </div>
        ) : (
          <section className="admin-job-details-content">
            <div className="job-details-topbar">
              <div>
                <button
                  className="job-back-btn"
                  onClick={() => navigate("/admin/jobs")}
                >
                  ← Back to Jobs
                </button>

                <h1>Job Details</h1>
                <p>View complete job posting information.</p>
              </div>

              <span
                className={`job-status-badge ${(job.status || "").toLowerCase()}`}
              >
                {job.status}
              </span>
            </div>

            <div className="job-details-main-card">
              <div className="job-details-title-row">
                <div>
                  <h2>{job.title || "Untitled Job"}</h2>
                  <p>{getCompanyName(company)}</p>
                </div>

                <span className="job-details-id">
                  ID: {job._id}
                </span>
              </div>

              <div className="job-details-meta-grid">
                <div>
                  <span>Location</span>
                  <strong>{getLocation(job.location)}</strong>
                </div>

                <div>
                  <span>Employment Type</span>
                  <strong>{job.employmentType || "Not specified"}</strong>
                </div>

                <div>
                  <span>Work Mode</span>
                  <strong>{job.workMode || "Not specified"}</strong>
                </div>

                <div>
                  <span>Experience Level</span>
                  <strong>{job.experienceLevel || "Not specified"}</strong>
                </div>

                <div>
                  <span>Salary</span>
                  <strong>{getSalary(job.salary)}</strong>
                </div>

                <div>
                  <span>Posted Date</span>
                  <strong>{formatDate(job.createdAt)}</strong>
                </div>

                <div>
                  <span>Application Deadline</span>
                  <strong>{formatDate(job.applicationDeadline)}</strong>
                </div>

                <div>
                  <span>Published Date</span>
                  <strong>{formatDate(job.publishedAt)}</strong>
                </div>
              </div>
            </div>

            <div className="job-details-section-card">
              <h3>Job Description</h3>
              <p>{job.description || "No description provided."}</p>
            </div>

            <div className="job-details-two-columns">
              <div className="job-details-section-card">
                <h3>Responsibilities</h3>

                {job.responsibilities?.length > 0 ? (
                  <ul>
                    {job.responsibilities.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p>No responsibilities provided.</p>
                )}
              </div>

              <div className="job-details-section-card">
                <h3>Requirements</h3>

                {job.requirements?.length > 0 ? (
                  <ul>
                    {job.requirements.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p>No requirements provided.</p>
                )}
              </div>
            </div>

            <div className="job-details-section-card">
              <h3>Required Skills</h3>

              <div className="job-skills-list">
                {job.requiredSkills?.length > 0 ? (
                  job.requiredSkills.map((skill, index) => (
                    <span key={index}>{skill}</span>
                  ))
                ) : (
                  <p>No specific skills provided.</p>
                )}
              </div>
            </div>

            <div className="job-details-section-card">
              <h3>Company Information</h3>

              <div className="job-company-info">
                <div>
                  <span>Company Name</span>
                  <strong>{getCompanyName(company)}</strong>
                </div>

                <div>
                  <span>Company Email</span>
                  <strong>{company?.companyEmail || "Not available"}</strong>
                </div>

                <div>
                  <span>Website</span>
                  <strong>{company?.website || "Not available"}</strong>
                </div>

                <div>
                  <span>Company Location</span>
                  <strong>
                    {[company?.city, company?.country]
                      .filter(Boolean)
                      .join(", ") || "Not available"}
                  </strong>
                </div>

                <div>
                  <span>Company Verification</span>
                  <strong>
                    {company?.verificationStatus || "Not available"}
                  </strong>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default AdminJobDetailsPage;
