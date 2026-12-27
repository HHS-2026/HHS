
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import {
  getCandidateById,
  getAllProjects,
  assignProjectToCandidate,
  analyzeCandidateProfile,
} from "../services/adminService";

import "./AdminCandidateDetailsPage.css";

function AdminCandidateDetailsPage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  // Assign Project Modal state
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState("");
  const [projectSearch, setProjectSearch] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projectDeadline, setProjectDeadline] = useState("");
  const [savingAssignment, setSavingAssignment] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState("All");

  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiResult, setAiResult] = useState(null);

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

  useEffect(() => {
    if (!feedback.message) return;
    const timer = setTimeout(() => {
      setFeedback({ type: "", message: "" });
    }, 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!isAssignModalOpen && !isAiModalOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (isAssignModalOpen && !savingAssignment) {
          setIsAssignModalOpen(false);
        }
        if (isAiModalOpen && !aiLoading) {
          setIsAiModalOpen(false);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAssignModalOpen, savingAssignment, isAiModalOpen, aiLoading]);

  const runAiAnalysis = async () => {
    setIsAiModalOpen(true);
    setAiLoading(true);
    setAiError("");
    setAiResult(null);

    try {
      const response = await analyzeCandidateProfile(id);
      setAiResult(response.data || null);
    } catch (err) {
      setAiError(err.message || "Unable to run AI analysis.");
    } finally {
      setAiLoading(false);
    }
  };

  const closeAiModal = () => {
    if (aiLoading) return;
    setIsAiModalOpen(false);
  };

  const getMinDeadlineValue = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const openAssignModal = async () => {
    setIsAssignModalOpen(true);
    setProjectsError("");
    setProjectSearch("");
    setSelectedProjectId("");
    setProjectDeadline("");

    try {
      setProjectsLoading(true);
      const response = await getAllProjects({
        page: 1,
        limit: 100,
        excludeCandidateId: id,
      });
      setProjects(response.data || []);
    } catch (err) {
      setProjectsError(err.message || "Unable to load projects.");
      setProjects([]);
    } finally {
      setProjectsLoading(false);
    }
  };

  const closeAssignModal = () => {
    if (savingAssignment) return;
    setIsAssignModalOpen(false);
    setProjectsError("");
  };

  const handleSaveAssignedProject = async () => {
    if (!selectedProjectId) {
      setProjectsError("Please select a project first.");
      return;
    }

    if (!projectDeadline) {
      setProjectsError("Please select a deadline date and time.");
      return;
    }

    const parsedDeadline = new Date(projectDeadline);
    if (
      Number.isNaN(parsedDeadline.getTime()) ||
      parsedDeadline <= new Date()
    ) {
      setProjectsError("Deadline must be a future date and time.");
      return;
    }

    try {
      setSavingAssignment(true);
      setProjectsError("");

      const response = await assignProjectToCandidate(
        id,
        selectedProjectId,
        parsedDeadline.toISOString()
      );

      if (response.data) {
        setCandidate(response.data);
      }

      setIsAssignModalOpen(false);
      setFeedback({
        type: "success",
        message: response.message || "Project assigned successfully.",
      });
    } catch (err) {
      setProjectsError(err.message || "Unable to assign project.");
    } finally {
      setSavingAssignment(false);
    }
  };

  const filteredProjects = useMemo(() => {
    const query = projectSearch.trim().toLowerCase();
    if (!query) return projects;

    return projects.filter((project) => {
      const displayType = project.type || project.subType || "";
      return (
        (project.name || "").toLowerCase().includes(query) ||
        (project.level || "").toLowerCase().includes(query) ||
        displayType.toLowerCase().includes(query) ||
        (project.description || "").toLowerCase().includes(query)
      );
    });
  }, [projects, projectSearch]);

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

  const formatDateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatStatus = (value) =>
    value
      ?.replaceAll("_", " ")

      .replace(/\b\w/g, (char) => char.toUpperCase()) || "—";


   const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const candidatePhotoUrl =
  candidate?.photoUrl ||
  (candidate?.photo
    ? `${API_BASE_URL}/candidate-photos/${candidate.photo}`
    : "");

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

  const assignedProjects = useMemo(() => {
    if (!candidate) return [];
    if (Array.isArray(candidate.assignedProjects) && candidate.assignedProjects.length > 0) {
      return candidate.assignedProjects.filter((item) => item?.project);
    }
    if (candidate.assignedProject) {
      return [
        {
          project: candidate.assignedProject,
          assignedAt: candidate.assignedProjectAt || null,
          deadline: candidate.assignedProjectDeadline || null,
        },
      ];
    }
    return [];
  }, [candidate]);

  const assignedProjectsByMonth = useMemo(() => {
    const groupsMap = new Map();

    const sorted = [...assignedProjects].sort((a, b) => {
      const timeA = a.assignedAt ? new Date(a.assignedAt).getTime() : 0;
      const timeB = b.assignedAt ? new Date(b.assignedAt).getTime() : 0;
      return timeB - timeA;
    });

    for (const entry of sorted) {
      const parsed = entry.assignedAt ? new Date(entry.assignedAt) : null;
      const isValidDate = parsed && !Number.isNaN(parsed.getTime());

      const key = isValidDate
        ? `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}`
        : "unknown";

      const label = isValidDate
        ? parsed.toLocaleDateString("en-GB", {
            month: "long",
            year: "numeric",
          })
        : "Unknown Date";

      if (!groupsMap.has(key)) {
        groupsMap.set(key, { key, label, items: [] });
      }
      groupsMap.get(key).items.push(entry);
    }

    return Array.from(groupsMap.values());
  }, [assignedProjects]);

  const visibleMonthGroups = useMemo(() => {
    if (selectedMonth === "All") return assignedProjectsByMonth;
    return assignedProjectsByMonth.filter((group) => group.key === selectedMonth);
  }, [assignedProjectsByMonth, selectedMonth]);

  const isPaidPlan = Boolean(candidate?.isPaidPlan);
  const maxAssignedProjects = isPaidPlan
    ? null
    : candidate?.maxAssignedProjects ?? 1;
  const canAssignMoreProjects =
    isPaidPlan || assignedProjects.length < maxAssignedProjects;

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
              <div className="candidate-header-actions">
                <button
                  type="button"
                  className="candidate-ai-analysis-btn"
                  onClick={runAiAnalysis}
                  disabled={aiLoading}
                >
                  ✦ AI Analysis
                </button>

                {canAssignMoreProjects && (
                  <button
                    type="button"
                    className="candidate-assign-project-btn"
                    onClick={openAssignModal}
                  >
                    Assign Project
                  </button>
                )}

                <span className="candidate-profile-status">
                  {formatStatus(candidate.profileStatus)}
                </span>
              </div>
            )}
          </div>

          {feedback.message && (
            <div
              role="status"
              className={`candidate-assign-feedback feedback-${feedback.type}`}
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
              {/* Assigned Project(s) */}
              <section className="recruiter-review-section">
                <div className="candidate-assigned-header">
                  <h2>{isPaidPlan ? "Assigned Projects" : "Assigned Project"}</h2>

                  <div className="candidate-assigned-meta">
                    {candidate.subscriptionPlan?.title && (
                      <span
                        className={`candidate-plan-badge ${
                          isPaidPlan ? "plan-paid" : "plan-free"
                        }`}
                      >
                        {candidate.subscriptionPlan.title}
                      </span>
                    )}

                    {isPaidPlan && (
                      <span className="candidate-project-quota">
                        {assignedProjects.length}{" "}
                        {assignedProjects.length === 1 ? "project" : "projects"} assigned
                      </span>
                    )}

                    {assignedProjectsByMonth.length > 0 && (
                      <select
                        className="candidate-month-filter"
                        aria-label="Filter assigned projects by month"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                      >
                        <option value="All">All Months</option>
                        {assignedProjectsByMonth.map((group) => (
                          <option key={group.key} value={group.key}>
                            {group.label} ({group.items.length})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {assignedProjects.length > 0 ? (
                  <div className="candidate-assigned-month-groups">
                    {visibleMonthGroups.map((group) => (
                      <div className="candidate-month-group" key={group.key}>
                        <div className="candidate-month-group-header">
                          <span className="candidate-month-title">
                            {group.label}
                          </span>
                          <span className="candidate-month-count">
                            {group.items.length}{" "}
                            {group.items.length === 1 ? "project" : "projects"}
                          </span>
                        </div>

                        <div className="candidate-assigned-projects-list">
                          {group.items.map((entry, index) => {
                            const projectItem = entry.project;
                            if (!projectItem) return null;

                            return (
                              <div
                                className="candidate-assigned-project-card"
                                key={projectItem._id || index}
                              >
                                <div className="candidate-assigned-project-top">
                                  <div>
                                    <h4>{showValue(projectItem.name)}</h4>
                                    <div className="candidate-assigned-dates">
                                      <span className="candidate-assigned-date">
                                        Assigned on {formatDate(entry.assignedAt)}
                                      </span>
                                      {entry.deadline && (
                                        <span
                                          className={`candidate-assigned-deadline ${
                                            new Date(entry.deadline) < new Date()
                                              ? "is-overdue"
                                              : ""
                                          }`}
                                        >
                                          • Deadline: {formatDateTime(entry.deadline)}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="candidate-assigned-badges">
                                    <span
                                      className={`candidate-project-level level-${(
                                        projectItem.level || ""
                                      ).toLowerCase()}`}
                                    >
                                      {showValue(projectItem.level)}
                                    </span>

                                    <span className="candidate-project-type">
                                      {showValue(
                                        projectItem.type || projectItem.subType
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="recruiter-section-description">
                    {isPaidPlan
                      ? 'No projects assigned yet. Click "Assign Project" to assign projects to this candidate.'
                      : 'No project assigned yet. Click "Assign Project" to assign one to this candidate.'}
                  </p>
                )}
              </section>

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


              {/* Resume Document */}
              <section className="recruiter-review-section">
                <h2>Resume Document</h2>

                {candidate.resume?.fileName ? (
                  <div className="recruiter-info-grid">
                    <InfoItem
                      label="File Name"
                      value={candidate.resume.originalName || candidate.resume.fileName}
                    />

                    <InfoItem
                      label="File Type"
                      value={candidate.resume.mimeType}
                    />

                    <InfoItem
                      label="File Size"
                      value={
                        candidate.resume.fileSize
                          ? `${(candidate.resume.fileSize / (1024 * 1024)).toFixed(2)} MB`
                          : "—"
                      }
                    />

                    <InfoItem
                      label="Uploaded Date"
                      value={formatDate(candidate.resume.uploadedAt)}
                    />
                  </div>
                ) : (
                  <p className="recruiter-section-description">
                    No resume document uploaded.
                  </p>
                )}
              </section>

              {/* Resume Builder */}
              <section className="recruiter-review-section">
                <h2>Resume Builder</h2>

                {[
                  ["Professional Summary", candidate.rSummary],
                  ["Skills", candidate.rSkills],
                  ["Work Experience", candidate.rExp],
                  ["Education", candidate.rEdu],
                  ["Projects", candidate.rProjects],
                  ["Certifications", candidate.rCerts],
                ].some(([, value]) => value?.trim()) ? (
                  <div className="candidate-detail-list">
                    {[
                      ["Professional Summary", candidate.rSummary],
                      ["Skills", candidate.rSkills],
                      ["Work Experience", candidate.rExp],
                      ["Education", candidate.rEdu],
                      ["Projects", candidate.rProjects],
                      ["Certifications", candidate.rCerts],
                    ].map(([label, value]) =>
                      value?.trim() ? (
                        <div
                          className="candidate-detail-card candidate-detail-card-column"
                          key={label}
                        >
                          <h4>{label}</h4>
                          <p className="candidate-detail-description">
                            {value}
                          </p>
                        </div>
                      ) : null
                    )}
                  </div>
                ) : (
                  <p className="recruiter-section-description">
                    No resume builder information added.
                  </p>
                )}
              </section>

              {/* Cover Letter */}
              <section className="recruiter-review-section">
                <h2>Cover Letter</h2>

                {candidate.coverLetter?.trim() ? (
                  <div className="recruiter-description">
                    <p>{candidate.coverLetter}</p>
                  </div>
                ) : (
                  <p className="recruiter-section-description">
                    No cover letter added.
                  </p>
                )}
              </section>

              {/* Portfolio & Project Links */}
              <section className="recruiter-review-section">
                <h2>Portfolio & Project Links</h2>

                {candidate.projectLinks?.length > 0 ? (
                  <div className="candidate-detail-list">
                    {candidate.projectLinks.map((item, index) => (
                      <div
                        className="candidate-detail-card"
                        key={item._id || index}
                      >
                        <div>
                          <h4>{showValue(item.label)}</h4>

                          {item.url ? (
                            <a
                              className="candidate-profile-link"
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              View Project
                            </a>
                          ) : (
                            <p>—</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="recruiter-section-description">
                    No project links added.
                  </p>
                )}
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

      {/* AI Analysis Modal */}
      {isAiModalOpen && (
        <div
          className="assign-project-modal-backdrop"
          onClick={closeAiModal}
        >
          <div
            className="assign-project-modal ai-analysis-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-analysis-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="assign-project-modal-header">
              <div>
                <p>AI PROFILE EVALUATION</p>
                <h2 id="ai-analysis-modal-title">AI Candidate Analysis</h2>
              </div>

              <button
                type="button"
                className="assign-project-modal-close"
                aria-label="Close modal"
                disabled={aiLoading}
                onClick={closeAiModal}
              >
                ×
              </button>
            </div>

            <div className="ai-analysis-content">
              {aiLoading ? (
                <div className="ai-analysis-loading">
                  <div className="ai-analysis-spinner" />
                  <strong>Analyzing candidate profile...</strong>
                  <span>
                    Evaluating skills, experience, specialization, and best
                    project fit.
                  </span>
                </div>
              ) : aiError ? (
                <div className="ai-analysis-error-box">
                  <p>{aiError}</p>
                  <button
                    type="button"
                    className="candidate-assign-project-btn"
                    onClick={runAiAnalysis}
                  >
                    Try Again
                  </button>
                </div>
              ) : aiResult?.analysis ? (
                <>
                  {/* Top Badges */}
                  <div className="ai-analysis-highlights">
                    <div className="ai-highlight-card">
                      <span>Estimated Level</span>
                      <span
                        className={`candidate-project-level level-${(
                          aiResult.analysis.estimatedLevel || ""
                        ).toLowerCase()}`}
                      >
                        {aiResult.analysis.estimatedLevel}
                      </span>
                    </div>

                    <div className="ai-highlight-card">
                      <span>Recommended Project Type</span>
                      <span className="candidate-project-type">
                        {aiResult.analysis.recommendedProjectType}
                      </span>
                    </div>

                    <div className="ai-highlight-card ai-highlight-wide">
                      <span>Specialization</span>
                      <strong>{aiResult.analysis.specialization}</strong>
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="ai-analysis-block">
                    <h3>Profile Summary</h3>
                    <p>{aiResult.analysis.summary}</p>
                  </div>

                  {/* Level & Project Fit */}
                  <div className="ai-analysis-grid">
                    <div className="ai-analysis-block">
                      <h3>Level Assessment</h3>
                      <p>{aiResult.analysis.levelReason}</p>
                    </div>

                    <div className="ai-analysis-block">
                      <h3>Project Recommendation</h3>
                      <p>{aiResult.analysis.projectRecommendation}</p>
                    </div>
                  </div>

                  {/* Strengths & Gaps */}
                  <div className="ai-analysis-grid">
                    <div className="ai-analysis-block">
                      <h3>Key Strengths</h3>
                      {aiResult.analysis.strengths?.length > 0 ? (
                        <ul className="ai-analysis-list ai-list-strengths">
                          {aiResult.analysis.strengths.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p>No specific strengths identified yet.</p>
                      )}
                    </div>

                    <div className="ai-analysis-block">
                      <h3>Profile Gaps / Notes</h3>
                      {aiResult.analysis.profileGaps?.length > 0 ? (
                        <ul className="ai-analysis-list ai-list-gaps">
                          {aiResult.analysis.profileGaps.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p>Profile looks complete.</p>
                      )}
                    </div>
                  </div>

                  {/* Matching Available Projects from DB */}
                  {aiResult.matchingProjects?.length > 0 && (
                    <div className="ai-analysis-block">
                      <h3>Suggested Available Projects</h3>
                      <div className="ai-matching-projects">
                        {aiResult.matchingProjects.map((proj) => (
                          <div className="ai-matching-project-item" key={proj._id}>
                            <strong>{proj.name}</strong>
                            <div className="assign-project-option-badges">
                              <span
                                className={`candidate-project-level level-${(
                                  proj.level || ""
                                ).toLowerCase()}`}
                              >
                                {proj.level}
                              </span>
                              <span className="candidate-project-type">
                                {proj.type}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </div>

            <div className="assign-project-modal-footer">
              <button
                type="button"
                className="assign-project-cancel-btn"
                disabled={aiLoading}
                onClick={closeAiModal}
              >
                Close
              </button>

              {!aiLoading && aiResult && (
                <button
                  type="button"
                  className="assign-project-save-btn"
                  onClick={runAiAnalysis}
                >
                  Re-analyze
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Assign Project Modal */}
      {isAssignModalOpen && (
        <div
          className="assign-project-modal-backdrop"
          onClick={closeAssignModal}
        >
          <div
            className="assign-project-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="assign-project-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="assign-project-modal-header">
              <div>
                <p>CANDIDATE ASSIGNMENT</p>
                <h2 id="assign-project-modal-title">Assign Project</h2>
              </div>

              <button
                type="button"
                className="assign-project-modal-close"
                aria-label="Close modal"
                disabled={savingAssignment}
                onClick={closeAssignModal}
              >
                ×
              </button>
            </div>

            <div className="assign-project-search">
              <input
                type="text"
                placeholder="Search projects by name, level or type..."
                value={projectSearch}
                onChange={(e) => setProjectSearch(e.target.value)}
              />
            </div>

            {projectsError && (
              <div className="assign-project-error">{projectsError}</div>
            )}

            <div className="assign-project-list">
              {projectsLoading ? (
                <div className="assign-project-empty">Loading projects...</div>
              ) : filteredProjects.length === 0 ? (
                <div className="assign-project-empty">
                  {projects.length === 0
                    ? "No projects available. Create a project first in the Projects module."
                    : "No projects match your search."}
                </div>
              ) : (
                filteredProjects.map((project) => {
                  const isSelected = selectedProjectId === project._id;
                  const displayType =
                    project.type === "Developer" && project.subType
                      ? project.subType
                      : project.type || project.subType || "—";

                  return (
                    <button
                      key={project._id}
                      type="button"
                      className={`assign-project-option ${
                        isSelected ? "selected" : ""
                      }`}
                      onClick={() => {
                        setSelectedProjectId(project._id);
                        setProjectsError("");
                      }}
                    >
                      <div className="assign-project-option-top">
                        <div className="assign-project-option-title">
                          <span
                            className={`assign-project-radio ${
                              isSelected ? "checked" : ""
                            }`}
                          >
                            {isSelected ? "✓" : ""}
                          </span>
                          <strong>{project.name}</strong>
                        </div>

                        <div className="assign-project-option-badges">
                          <span
                            className={`candidate-project-level level-${(
                              project.level || ""
                            ).toLowerCase()}`}
                          >
                            {project.level}
                          </span>
                          <span className="candidate-project-type">
                            {displayType}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="assign-project-deadline-field">
              <label htmlFor="assign-project-deadline">
                Deadline (Date &amp; Time)
              </label>
              <input
                id="assign-project-deadline"
                type="datetime-local"
                min={getMinDeadlineValue()}
                value={projectDeadline}
                onChange={(e) => {
                  setProjectDeadline(e.target.value);
                  setProjectsError("");
                }}
                required
              />
            </div>

            <div className="assign-project-modal-footer">
              <button
                type="button"
                className="assign-project-cancel-btn"
                disabled={savingAssignment}
                onClick={closeAssignModal}
              >
                Cancel
              </button>

              <button
                type="button"
                className="assign-project-save-btn"
                disabled={
                  savingAssignment || !selectedProjectId || !projectDeadline
                }
                onClick={handleSaveAssignedProject}
              >
                {savingAssignment ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminCandidateDetailsPage;
