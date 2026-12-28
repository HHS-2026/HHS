
import { useEffect, useState } from "react";
import CandidateSectionPage from "../components/CandidateSectionPage";
import { getMyCandidateProfile } from "../services/candidateService";

function CandidateResumePage() {
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadResume = async () => {
      try {
        const profile = await getMyCandidateProfile();
        setCandidate(profile);
      } catch (err) {
        setError(err.message || "Unable to load your resume.");
      } finally {
        setLoading(false);
      }
    };

    loadResume();
  }, []);

  const fullName = candidate
    ? `${candidate.firstName || ""} ${candidate.lastName || ""}`.trim()
    : "";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const photoUrl = candidate?.photoUrl ||
  (candidate?.photo
    ? `${API_BASE_URL}/candidate-photos/${candidate.photo}`
    : "");

  return (
    <CandidateSectionPage
      title="My Resume"
      description="Your professional profile and career information."
    >
      {loading ? (
        <div className="candidate-section-panel">
          <p>Loading your resume...</p>
        </div>
      ) : error ? (
        <div className="candidate-section-panel">
          <p>{error}</p>
        </div>
      ) : !candidate ? (
        <div className="candidate-section-panel">
          <h3>Resume not available</h3>
          <p>Please complete your candidate profile first.</p>
        </div>
      ) : (
        <div className="candidate-section-panel">
          <div className="candidate-resume-profile">
            {photoUrl ? (
              <img src={photoUrl} alt={fullName} />
            ) : (
              <div className="candidate-resume-avatar">
                {fullName.charAt(0).toUpperCase() || "C"}
              </div>
            )}

            <div>
              <h2>{fullName || "Candidate Name"}</h2>
              <h3>{candidate.headline || candidate.targetRole || "Professional Candidate"}</h3>
              <p>
                {[candidate.location?.city, candidate.location?.country]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              <span className="candidate-status-badge">
                {candidate.profileStatus || "Draft"}
              </span>
            </div>
          </div>

          <ResumeSection title="Professional Summary">
  <p>{candidate.bio || "No professional summary added yet."}</p>
</ResumeSection>

<ResumeSection title="Resume Builder">
  <ResumeField title="Resume Summary" value={candidate.rSummary} />
  <ResumeField title="Resume Skills" value={candidate.rSkills} />
  <ResumeField title="Resume Experience" value={candidate.rExp} />
  <ResumeField title="Resume Education" value={candidate.rEdu} />
  <ResumeField title="Resume Projects" value={candidate.rProjects} />
  <ResumeField title="Certifications" value={candidate.rCerts} />
</ResumeSection>

<ResumeSection title="Cover Letter">
  <ResumeField
    title="Cover Letter"
    value={candidate.coverLetter}
  />
</ResumeSection>

<ResumeSection title="Portfolio & Project Links">
  {candidate.projectLinks?.length ? (
    candidate.projectLinks.map((project, index) => (
      <div className="candidate-resume-entry" key={index}>
        <h4>{project.label || `Project ${index + 1}`}</h4>
        {project.url && (
          <a
            href={project.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {project.url}
          </a>
        )}
      </div>
    ))
  ) : (
    <p>No project links added yet.</p>
  )}
</ResumeSection>

          <ResumeSection title="Contact Information">
            <Info label="Phone" value={candidate.phone} />
            <Info label="Contact Email" value={candidate.contactEmail} />
            <Info label="Account Email" value={candidate.accountEmail} />
          </ResumeSection>

          <ResumeSection title="Professional Information">
            <Info label="Target Role" value={candidate.targetRole} />
            <Info label="Custom Role" value={candidate.customRole} />
            <Info
              label="Preferred Roles"
              value={candidate.preferredRoles?.join(", ")}
            />
            <Info
              label="Total Experience"
              value={
                candidate.totalExperienceYears !== undefined
                  ? `${candidate.totalExperienceYears} years`
                  : ""
              }
            />
          </ResumeSection>

          <ResumeSection title="Skills">
            {candidate.skills?.length ? (
              <div className="candidate-resume-skills">
                {candidate.skills.map((skill, index) => (
                  <span key={`${skill.name}-${index}`}>
                    {skill.name} · {skill.proficiency}
                  </span>
                ))}
              </div>
            ) : (
              <p>No skills added yet.</p>
            )}
          </ResumeSection>

          <ResumeSection title="Work Experience">
            {candidate.experience?.length ? (
              candidate.experience.map((item, index) => (
                <div className="candidate-resume-entry" key={index}>
                  <h4>{item.jobTitle}</h4>
                  <strong>{item.companyName}</strong>
                  <p>{item.employmentType} · {item.location}</p>
                  <p>
                    {item.startDate ? new Date(item.startDate).toLocaleDateString() : ""}
                    {" — "}
                    {item.isCurrent
                      ? "Present"
                      : item.endDate
                        ? new Date(item.endDate).toLocaleDateString()
                        : ""}
                  </p>
                  <p>{item.description}</p>
                </div>
              ))
            ) : (
              <p>No work experience added yet.</p>
            )}
          </ResumeSection>

          <ResumeSection title="Education">
            {candidate.education?.length ? (
              candidate.education.map((item, index) => (
                <div className="candidate-resume-entry" key={index}>
                  <h4>{item.degree}</h4>
                  <strong>{item.institution}</strong>
                  <p>{item.fieldOfStudy}</p>
                  <p>{item.description}</p>
                </div>
              ))
            ) : (
              <p>No education details added yet.</p>
            )}
          </ResumeSection>

          <ResumeSection title="Languages">
            {candidate.languages?.length ? (
              <div className="candidate-resume-skills">
                {candidate.languages.map((language, index) => (
                  <span key={`${language.name}-${index}`}>
                    {language.name} · {language.proficiency}
                  </span>
                ))}
              </div>
            ) : (
              <p>No languages added yet.</p>
            )}
          </ResumeSection>

          <ResumeSection title="Career Preferences">
            <Info label="Availability" value={candidate.availability} />
            <Info label="Work Preference" value={candidate.workPreference} />
          <Info
  label="Expected Salary"
  value={
    candidate.expectedSalary?.min != null ||
    candidate.expectedSalary?.max != null
      ? `${candidate.expectedSalary.currency || "PKR"} ${candidate.expectedSalary.min ?? "—"} - ${candidate.expectedSalary.max ?? "—"} / ${candidate.expectedSalary.period || "Monthly"}`
      : candidate.expectedSalary?.amount != null
        ? `${candidate.expectedSalary.currency || "PKR"} ${candidate.expectedSalary.amount} / ${candidate.expectedSalary.period || "Monthly"}`
        : ""
  }
/>
          </ResumeSection>

          <ResumeSection title="Professional Links">
            <Info label="LinkedIn" value={candidate.links?.linkedIn} />
            <Info label="Portfolio" value={candidate.links?.portfolio} />
          </ResumeSection>
        </div>
      )}
    </CandidateSectionPage>
  );
}

function ResumeSection({ title, children }) {
  return (
    <section className="candidate-resume-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function Info({ label, value }) {
  if (!value) return null;

  return (
    <div className="candidate-resume-info">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
function ResumeField({ title, value }) {
  if (!value?.trim()) return null;

  return (
    <div className="candidate-resume-entry">
      <h4>{title}</h4>
      <p style={{ whiteSpace: "pre-wrap" }}>{value}</p>
    </div>
  );
}

export default CandidateResumePage;
