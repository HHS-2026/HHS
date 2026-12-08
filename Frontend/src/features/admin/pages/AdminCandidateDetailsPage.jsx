
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import { getCandidateById } from "../services/adminService";

import "./AdminCandidateDetailsPage.css";

function AdminCandidateDetailsPage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch candidate details from backend
  useEffect(() => {
    let isMounted = true;

    const fetchCandidateDetails = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getCandidateById(id);

        if (isMounted) {
          setCandidate(response.data);
        }
      } catch (error) {
        if (isMounted) {
          setError(
            error.message || "Unable to load candidate details."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchCandidateDetails();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const showValue = (value) => {
    if (value === 0) return "0";
    if (value === null || value === undefined || value === "") {
      return "—";
    }

    return value;
  };

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatStatus = (value) =>
    value
      ?.replaceAll("_", " ")

      .replace(/\b\w/g, (char) => char.toUpperCase()) || "—";


      const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const candidatePhotoUrl = candidate?.photo
  ? `${API_BASE_URL}/candidate-photos/${candidate.photo}`
  : "";

 const formatSalary = (salary) => {
  if (!salary || typeof salary !== "object") {
    return "—";
  }

  const { amount, min, max, currency, period } = salary;

  const unit = [currency || "PKR", period || "Monthly"].join(" ");

  // New salary range
  if (min != null || max != null) {
    if (min != null && max != null) {
      return `${min.toLocaleString()} - ${max.toLocaleString()} ${unit}`;
    }

    if (min != null) {
      return `From ${min.toLocaleString()} ${unit}`;
    }

    return `Up to ${max.toLocaleString()} ${unit}`;
  }

  // Backward compatibility with old records
  if (amount != null) {
    return `${amount.toLocaleString()} ${unit}`;
  }

  return "—";
};

  const InfoItem = ({ label, value }) => (
    <div className="recruiter-info-item">
      <span className="recruiter-info-label">{label}</span>
      <span className="recruiter-info-value">
        {showValue(value)}
      </span>
    </div>
  );

  return (
    <div className="admin-dashboard admin-candidate-details-page">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        <div className="recruiter-details-page">

          {/* Page Heading */}
          <div className="recruiter-details-heading">
            <div>
              <button
                type="button"
                className="back-to-recruiters-btn"
                onClick={() => navigate("/admin/candidates")}
              >
                ← Back to Candidates
              </button>

              <h1>Candidate Profile</h1>

              <p>
                View candidate information and professional profile details.
              </p>
            </div>

            {candidate && (
              <span className="candidate-profile-status">
                {formatStatus(candidate.profileStatus)}
              </span>
            )}
          </div>

          {/* Candidate ID */}
          <div className="recruiter-review-id">
            <span>Candidate ID</span>
            <strong>{id}</strong>
          </div>

          {/* Loading */}
          {loading && (
            <section className="recruiter-review-section">
              <p className="recruiter-section-description">
                Loading candidate details...
              </p>
            </section>
          )}

          {/* Error */}
          {!loading && error && (
            <section className="recruiter-review-section">
              <p className="recruiter-section-description">
                {error}
              </p>

              <button
                type="button"
                className="back-to-recruiters-btn"
                onClick={() => navigate("/admin/candidates")}
              >
                Back to Candidates
              </button>
            </section>
          )}

          {/* Candidate Details */}
          {!loading && !error && candidate && (
            <>
              {/* Personal Information */}
              <section className="recruiter-review-section">
                <h2>Personal Information</h2>

                <div className="candidate-profile-header">
                  <div className="candidate-profile-avatar">
                   {candidatePhotoUrl ? (
  <img
    src={candidatePhotoUrl}
    alt={`${candidate.firstName || ""} ${candidate.lastName || ""}`}
    onError={(e) => {
      e.currentTarget.style.display = "none";
    }}
  />
) : (
                      `${candidate.firstName?.[0] || ""}${candidate.lastName?.[0] || ""}`.toUpperCase() || "?"
                    )}
                  </div>

                  <div>
                    <h3>
                      {`${candidate.firstName || ""} ${candidate.lastName || ""}`.trim() || "—"}
                    </h3>

                    <p>{showValue(candidate.headline)}</p>
                  </div>
                </div>

                <div className="recruiter-info-grid">
                  <InfoItem
                    label="Full Name"
                    value={`${candidate.firstName || ""} ${candidate.lastName || ""}`.trim()}
                  />

                  <InfoItem
                    label="Email Address"
                    value={candidate.email || candidate.user?.email}
                  />

                  <InfoItem
                    label="Phone Number"
                    value={candidate.phone}
                  />

                  <InfoItem
                    label="Country"
                    value={candidate.location?.country}
                  />

                  <InfoItem
                    label="City"
                    value={candidate.location?.city}
                  />
                </div>
              </section>

              {/* Professional Information */}
              <section className="recruiter-review-section">
                <h2>Professional Information</h2>

                <div className="recruiter-info-grid">
                  <InfoItem
                    label="Professional Headline"
                    value={candidate.headline}
                  />

                  <InfoItem
                    label="Target Role"
                    value={candidate.targetRole}
                  />

                  <InfoItem
                    label="Custom Role"
                    value={candidate.customRole}
                  />

                  <InfoItem
                    label="Total Experience"
                    value={`${showValue(candidate.totalExperienceYears)} years`}
                  />

                  <InfoItem
                    label="Availability"
                    value={candidate.availability}
                  />

                  <InfoItem
                    label="Work Preference"
                    value={candidate.workPreference}
                  />

                  <InfoItem
                    label="Expected Salary"
                    value={formatSalary(candidate.expectedSalary)}
                  />
                </div>

                <div className="recruiter-description">
                  <span className="recruiter-info-label">
                    Professional Bio
                  </span>

                  <p>{showValue(candidate.bio)}</p>
                </div>
              </section>

              {/* Skills */}
              <section className="recruiter-review-section">
                <h2>Skills</h2>

                {candidate.skills?.length > 0 ? (
                  <div className="candidate-detail-list">
                    {candidate.skills.map((skill, index) => (
                      <div className="candidate-detail-card" key={skill._id || index}>
                        <div>
                          <h4>{showValue(skill.name)}</h4>
                          <p>{showValue(skill.proficiency)}</p>
                        </div>

                        <span>
                          {showValue(skill.yearsOfExperience)} years
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="recruiter-section-description">
                    No skills added.
                  </p>
                )}
              </section>

              {/* Work Experience */}
              <section className="recruiter-review-section">
                <h2>Work Experience</h2>

                {candidate.experience?.length > 0 ? (
                  <div className="candidate-detail-list">
                    {candidate.experience.map((item, index) => (
                      <div
                        className="candidate-detail-card candidate-detail-card-column"
                        key={item._id || index}
                      >
                        <h4>{showValue(item.jobTitle)}</h4>

                        <p>{showValue(item.companyName)}</p>

                        <div className="recruiter-info-grid">
                          <InfoItem
                            label="Employment Type"
                            value={item.employmentType}
                          />

                          <InfoItem
                            label="Location"
                            value={item.location}
                          />

                          <InfoItem
                            label="Start Date"
                            value={formatDate(item.startDate)}
                          />

                          <InfoItem
                            label="End Date"
                            value={
                              item.isCurrent
                                ? "Currently Working"
                                : formatDate(item.endDate)
                            }
                          />
                        </div>

                        <p className="candidate-detail-description">
                          {showValue(item.description)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="recruiter-section-description">
                    No work experience added.
                  </p>
                )}
              </section>

              {/* Education */}
              <section className="recruiter-review-section">
                <h2>Education</h2>

                {candidate.education?.length > 0 ? (
                  <div className="candidate-detail-list">
                    {candidate.education.map((item, index) => (
                      <div
                        className="candidate-detail-card candidate-detail-card-column"
                        key={item._id || index}
                      >
                        <h4>{showValue(item.degree)}</h4>

                        <p>{showValue(item.institution)}</p>

                        <div className="recruiter-info-grid">
                          <InfoItem
                            label="Field of Study"
                            value={item.fieldOfStudy}
                          />

                          <InfoItem
                            label="Start Date"
                            value={formatDate(item.startDate)}
                          />

                          <InfoItem
                            label="End Date"
                            value={
                              item.isCurrent
                                ? "Currently Studying"
                                : formatDate(item.endDate)
                            }
                          />
                        </div>

                        <p className="candidate-detail-description">
                          {showValue(item.description)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="recruiter-section-description">
                    No education details added.
                  </p>
                )}
              </section>

              {/* Languages */}
              <section className="recruiter-review-section">
                <h2>Languages</h2>

                {candidate.languages?.length > 0 ? (
                  <div className="candidate-detail-list">
                    {candidate.languages.map((language, index) => (
                      <div
                        className="candidate-detail-card"
                        key={language._id || index}
                      >
                        <h4>{showValue(language.name)}</h4>
                        <span>{showValue(language.proficiency)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="recruiter-section-description">
                    No languages added.
                  </p>
                )}
              </section>

              {/* Profile Links */}
              <section className="recruiter-review-section">
                <h2>Profile Links</h2>

                <div className="recruiter-info-grid">
                  <div className="recruiter-info-item">
                    <span className="recruiter-info-label">
                      LinkedIn
                    </span>

                    {candidate.links?.linkedIn ? (
                      <a
                        className="candidate-profile-link"
                        href={candidate.links.linkedIn}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View LinkedIn Profile
                      </a>
                    ) : (
                      <span className="recruiter-info-value">—</span>
                    )}
                  </div>

                  <div className="recruiter-info-item">
                    <span className="recruiter-info-label">
                      Portfolio
                    </span>

                    {candidate.links?.portfolio ? (
                      <a
                        className="candidate-profile-link"
                        href={candidate.links.portfolio}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View Portfolio
                      </a>
                    ) : (
                      <span className="recruiter-info-value">—</span>
                    )}
                  </div>
                </div>
              </section>

              {/* Profile Overview */}
              <section className="recruiter-review-section">
                <h2>Profile Overview</h2>

                <div className="recruiter-info-grid">
                  <InfoItem
                    label="Profile Status"
                    value={formatStatus(candidate.profileStatus)}
                  />

                  <InfoItem
                    label="Profile Visibility"
                    value={candidate.profileVisibility}
                  />

                  <InfoItem
                    label="Created Date"
                    value={formatDate(candidate.createdAt)}
                  />

                  <InfoItem
                    label="Last Updated"
                    value={formatDate(candidate.updatedAt)}
                  />
                </div>
              </section>
            </>
          )}

        </div>
      </main>
    </div>
  );
}

export default AdminCandidateDetailsPage;
