
import { useNavigate } from "react-router-dom";

const JobCard = ({ job, onApply }) => {
  const navigate = useNavigate();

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

  const formatSalary = () => {
    const salary = job.salary;

    if (!salary) return "Not specified";

    if (salary.isNegotiable) return "Negotiable";

    if (salary.min == null && salary.max == null) {
      return "Not specified";
    }

    const currency = salary.currency || "PKR";

    if (salary.min != null && salary.max != null) {
      return `${currency} ${salary.min.toLocaleString()} - ${salary.max.toLocaleString()} / ${salary.period || "Monthly"}`;
    }

    if (salary.min != null) {
      return `From ${currency} ${salary.min.toLocaleString()}`;
    }

    return `Up to ${currency} ${salary.max.toLocaleString()}`;
  };

  const deadline = job.applicationDeadline
    ? new Date(job.applicationDeadline).toLocaleDateString()
    : "Not specified";

  return (
    <article className="candidate-job-card">
      <div className="job-card-top">
        <div className="job-company-avatar">
          {companyName.charAt(0).toUpperCase()}
        </div>

        <div className="job-company-info">
          <h3>{job.title}</h3>
          <p>{companyName}</p>
        </div>

        <span className="job-status-badge">
          Published
        </span>
      </div>

      <div className="job-card-tags">
        <span>{job.employmentType}</span>
        <span>{job.workMode}</span>
        <span>{job.experienceLevel || "Entry-level"}</span>
      </div>

      <p className="job-card-description">
        {job.description?.length > 160
          ? `${job.description.slice(0, 160)}...`
          : job.description}
      </p>

      <div className="job-card-meta">
        <span>📍 {location || "Location not specified"}</span>
        <span>💰 {formatSalary()}</span>
        <span>Deadline: {deadline}</span>
      </div>

      {job.requiredSkills?.length > 0 && (
        <div className="job-card-skills">
          {job.requiredSkills.slice(0, 5).map((skill, index) => (
            <span key={`${skill}-${index}`}>{skill}</span>
          ))}
        </div>
      )}

      <div className="job-card-actions">
        <button
          type="button"
          className="job-details-btn"
          onClick={() =>
            navigate(`/candidate/dashboard/jobs/${job._id}`)
          }
        >
          View Details
        </button>

        <button
          type="button"
          className="job-apply-btn"
          onClick={() => onApply(job)}
        >
          Apply Now
        </button>
      </div>
    </article>
  );
};

export default JobCard;
