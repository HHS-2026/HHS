
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { ROUTES } from "../../../../routes";
import { createJob } from "../services/companyJobService";

import "./CreateJobPage.css";

const initialForm = {
  title: "",
  description: "",
  responsibilities: "",
  requirements: "",
  country: "Pakistan",
  city: "",
  employmentType: "Full-time",
  workMode: "On-site",
  experienceLevel: "Entry-level",
  salaryMin: "",
  salaryMax: "",
  currency: "PKR",
  salaryPeriod: "Monthly",
  isNegotiable: false,
  requiredSkills: "",
  applicationDeadline: "",
};

function CreateJobPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const prepareJobData = () => ({
    title: formData.title.trim(),
    description: formData.description.trim(),

    responsibilities: formData.responsibilities
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean),

    requirements: formData.requirements
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean),

    location: {
      country: formData.country.trim(),
      city: formData.city.trim(),
    },

    employmentType: formData.employmentType,
    workMode: formData.workMode,
    experienceLevel: formData.experienceLevel,

    salary: {
      min: formData.salaryMin === "" ? null : Number(formData.salaryMin),
      max: formData.salaryMax === "" ? null : Number(formData.salaryMax),
      currency: formData.currency,
      period: formData.salaryPeriod,
      isNegotiable: formData.isNegotiable,
    },

    requiredSkills: formData.requiredSkills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean),

    applicationDeadline: formData.applicationDeadline || null,
  });

  const validateForm = () => {
    if (!formData.title.trim()) {
      return "Job title is required.";
    }

    if (!formData.description.trim()) {
      return "Job description is required.";
    }

    if (!formData.city.trim()) {
      return "Please enter the job location city.";
    }

    if (
      formData.salaryMin !== "" &&
      Number(formData.salaryMin) < 0
    ) {
      return "Minimum salary cannot be negative.";
    }

    if (
      formData.salaryMax !== "" &&
      Number(formData.salaryMax) < 0
    ) {
      return "Maximum salary cannot be negative.";
    }

    if (
      formData.salaryMin !== "" &&
      formData.salaryMax !== "" &&
      Number(formData.salaryMin) > Number(formData.salaryMax)
    ) {
      return "Maximum salary must be greater than minimum salary.";
    }

    if (
      formData.applicationDeadline &&
      new Date(formData.applicationDeadline) <= new Date()
    ) {
      return "Application deadline must be a future date.";
    }

    return "";
  };

  const handleSubmit = async (status) => {
    setError("");
    setSuccess("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);

      const jobData = {
        ...prepareJobData(),
        status,
      };

      const response = await createJob(jobData);

      setSuccess(
        response.message ||
        (status === "Published"
          ? "Job published successfully."
          : "Job saved as draft successfully.")
      );

      setTimeout(() => {
        navigate(ROUTES.companyJobs);
      }, 1200);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to save job. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="create-job-page">
      <div className="create-job-container">

        {/* Header */}
        <header className="create-job-header">
          <div>
            <span className="create-job-eyebrow">
              COMPANY DASHBOARD
            </span>

            <h1>Create a Job</h1>

            <p>
              Add job details to find the right candidates for your company.
            </p>
          </div>

          <button
            type="button"
            className="back-to-jobs-btn"
            onClick={() => navigate(ROUTES.companyJobs)}
          >
            ← Back to My Jobs
          </button>
        </header>

        {/* Form */}
        <form
          className="create-job-form"
          onSubmit={(event) => event.preventDefault()}
        >

          {/* Basic Information */}
          <section className="job-form-section">
            <div className="job-form-section-heading">
              <span>01</span>
              <div>
                <h2>Basic Information</h2>
                <p>Provide the main details about this position.</p>
              </div>
            </div>

            <div className="job-form-grid">
              <div className="job-form-group full-width">
                <label htmlFor="title">
                  Job Title <span>*</span>
                </label>

                <input
                  id="title"
                  name="title"
                  type="text"
                  placeholder="e.g. Junior MERN Stack Developer"
                  value={formData.title}
                  onChange={handleChange}
                  maxLength={120}
                  required
                />
              </div>

              <div className="job-form-group full-width">
                <label htmlFor="description">
                  Job Description <span>*</span>
                </label>

                <textarea
                  id="description"
                  name="description"
                  rows="6"
                  placeholder="Describe the role, team and opportunity..."
                  value={formData.description}
                  onChange={handleChange}
                  maxLength={10000}
                  required
                />
              </div>

              <div className="job-form-group">
                <label htmlFor="employmentType">
                  Employment Type <span>*</span>
                </label>

                <select
                  id="employmentType"
                  name="employmentType"
                  value={formData.employmentType}
                  onChange={handleChange}
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Internship">Internship</option>
                  <option value="Freelance">Freelance</option>
                </select>
              </div>

              <div className="job-form-group">
                <label htmlFor="experienceLevel">
                  Experience Level
                </label>

                <select
                  id="experienceLevel"
                  name="experienceLevel"
                  value={formData.experienceLevel}
                  onChange={handleChange}
                >
                  <option value="Entry-level">Entry-level</option>
                  <option value="Junior">Junior</option>
                  <option value="Mid-level">Mid-level</option>
                  <option value="Senior">Senior</option>
                  <option value="Lead">Lead</option>
                </select>
              </div>
            </div>
          </section>

          {/* Responsibilities & Requirements */}
          <section className="job-form-section">
            <div className="job-form-section-heading">
              <span>02</span>
              <div>
                <h2>Responsibilities & Requirements</h2>
                <p>Explain what the candidate will do and what you expect.</p>
              </div>
            </div>

            <div className="job-form-grid">
              <div className="job-form-group full-width">
                <label htmlFor="responsibilities">
                  Key Responsibilities
                </label>

                <textarea
                  id="responsibilities"
                  name="responsibilities"
                  rows="5"
                  placeholder={"Develop and maintain web applications\nCollaborate with the development team\nWrite clean and maintainable code"}
                  value={formData.responsibilities}
                  onChange={handleChange}
                />

                <small>Write each responsibility on a new line.</small>
              </div>

              <div className="job-form-group full-width">
                <label htmlFor="requirements">
                  Job Requirements
                </label>

                <textarea
                  id="requirements"
                  name="requirements"
                  rows="5"
                  placeholder={"Bachelor's degree in Computer Science\nKnowledge of JavaScript and React\nGood problem-solving skills"}
                  value={formData.requirements}
                  onChange={handleChange}
                />

                <small>Write each requirement on a new line.</small>
              </div>

              <div className="job-form-group full-width">
                <label htmlFor="requiredSkills">
                  Required Skills
                </label>

                <input
                  id="requiredSkills"
                  name="requiredSkills"
                  type="text"
                  placeholder="React.js, Node.js, MongoDB, Express.js"
                  value={formData.requiredSkills}
                  onChange={handleChange}
                />

                <small>Separate skills using commas.</small>
              </div>
            </div>
          </section>

          {/* Location & Work Mode */}
          <section className="job-form-section">
            <div className="job-form-section-heading">
              <span>03</span>
              <div>
                <h2>Location & Work Mode</h2>
                <p>Where and how will the candidate work?</p>
              </div>
            </div>

            <div className="job-form-grid">
              <div className="job-form-group">
                <label htmlFor="country">Country</label>

                <input
                  id="country"
                  name="country"
                  type="text"
                  value={formData.country}
                  onChange={handleChange}
                />
              </div>

              <div className="job-form-group">
                <label htmlFor="city">
                  City <span>*</span>
                </label>

                <input
                  id="city"
                  name="city"
                  type="text"
                  placeholder="e.g. Islamabad"
                  value={formData.city}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="job-form-group">
                <label htmlFor="workMode">Work Mode</label>

                <select
                  id="workMode"
                  name="workMode"
                  value={formData.workMode}
                  onChange={handleChange}
                >
                  <option value="On-site">On-site</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>
            </div>
          </section>

          {/* Salary */}
          <section className="job-form-section">
            <div className="job-form-section-heading">
              <span>04</span>
              <div>
                <h2>Salary Information</h2>
                <p>Set a salary range or mark it as negotiable.</p>
              </div>
            </div>

            <div className="job-form-grid">
              <div className="job-form-group">
                <label htmlFor="salaryMin">Minimum Salary</label>

                <input
                  id="salaryMin"
                  name="salaryMin"
                  type="number"
                  min="0"
                  placeholder="50000"
                  value={formData.salaryMin}
                  onChange={handleChange}
                  disabled={formData.isNegotiable}
                />
              </div>

              <div className="job-form-group">
                <label htmlFor="salaryMax">Maximum Salary</label>

                <input
                  id="salaryMax"
                  name="salaryMax"
                  type="number"
                  min="0"
                  placeholder="100000"
                  value={formData.salaryMax}
                  onChange={handleChange}
                  disabled={formData.isNegotiable}
                />
              </div>

              <div className="job-form-group">
                <label htmlFor="currency">Currency</label>

                <select
                  id="currency"
                  name="currency"
                  value={formData.currency}
                  onChange={handleChange}
                >
                  <option value="PKR">PKR</option>
                  <option value="USD">USD</option>
                  <option value="GBP">GBP</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>

              <div className="job-form-group">
                <label htmlFor="salaryPeriod">Salary Period</label>

                <select
                  id="salaryPeriod"
                  name="salaryPeriod"
                  value={formData.salaryPeriod}
                  onChange={handleChange}
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Yearly">Yearly</option>
                </select>
              </div>

              <div className="job-form-group full-width">
                <label className="job-checkbox-label">
                  <input
                    type="checkbox"
                    name="isNegotiable"
                    checked={formData.isNegotiable}
                    onChange={handleChange}
                  />

                  Salary is negotiable
                </label>
              </div>
            </div>
          </section>

          {/* Application Deadline */}
          <section className="job-form-section">
            <div className="job-form-section-heading">
              <span>05</span>
              <div>
                <h2>Application Deadline</h2>
                <p>Set the last date for receiving applications.</p>
              </div>
            </div>

            <div className="job-form-grid">
              <div className="job-form-group">
                <label htmlFor="applicationDeadline">
                  Application Deadline
                </label>

                <input
                  id="applicationDeadline"
                  name="applicationDeadline"
                  type="date"
                  min={new Date().toLocaleDateString("en-CA")}
                  value={formData.applicationDeadline}
                  onChange={handleChange}
                />
              </div>
            </div>
          </section>

          {/* Feedback */}
          {error && (
            <div className="create-job-error">
              {error}
            </div>
          )}

          {success && (
            <div className="create-job-success">
              {success}
            </div>
          )}

          {/* Actions */}
          <div className="create-job-actions">
            <button
              type="button"
              className="cancel-job-btn"
              onClick={() => navigate(ROUTES.companyJobs)}
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="button"
              className="save-draft-btn"
              onClick={() => handleSubmit("Draft")}
              disabled={loading}
            >
              {loading ? "Saving..." : "Save as Draft"}
            </button>

            <button
              type="button"
              className="publish-job-btn"
              onClick={() => handleSubmit("Published")}
              disabled={loading}
            >
              {loading ? "Processing..." : "Publish Job"}
            </button>
          </div>

        </form>
      </div>
    </main>
  );
}

export default CreateJobPage;
