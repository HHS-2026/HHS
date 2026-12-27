
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
import { handleSessionExpiry } from "../../../utils/handleSessionExpiry";

// Get authentication token
const getToken = () => {
  return sessionStorage.getItem("token");
};

// Common Admin API request
const adminRequest = async (endpoint, options = {}) => {
  const token = getToken();

  if (!token) {
    throw new Error("Authentication required. Please login again.");
  }

  const response = await fetch(`${API_URL}/admin${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
  handleSessionExpiry(response);

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || "Admin request failed. Please try again."
    );
  }

  return result;
};

// Get Admin Dashboard Statistics
export const getDashboardStats = async () => {
  return adminRequest("/dashboard");
};

// Get All Companies
export const getAllCompanies = async () => {
  return adminRequest("/companies");
};

// Get Pending Companies
export const getPendingCompanies = async () => {
  return adminRequest("/companies/pending");
};

// Get Single Company Details
export const getCompanyById = async (companyId) => {
  return adminRequest(`/companies/${companyId}`);
};

// Review Company Verification
export const reviewCompany = async (companyId, data) => {
  return adminRequest(`/companies/${companyId}/review`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
};

// View Company Verification Document
// type: registration | identity
export const getCompanyDocument = async (companyId, type) => {
  const token = getToken();

  if (!token) {
    throw new Error("Authentication required. Please login again.");
  }

  const response = await fetch(
    `${API_URL}/admin/companies/${companyId}/documents/${type}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  handleSessionExpiry(response);

  if (!response.ok) {
    let message = "Unable to load company document.";

    try {
      const result = await response.json();
      message = result.message || message;
    } catch {
      // Keep default error message
    }

    throw new Error(message);
  }

  return response.blob();
};

// Start Company Verification Review
export const startCompanyReview = async (companyId) => {
 return adminRequest(`/companies/${companyId}/start-review`, {
    method: "PATCH",
  });
};

// View Recruiter Verification Document
// type: affiliation | identity
export const getRecruiterDocument = async (recruiterId, type) => {
  const token = getToken();

  if (!token) {
    throw new Error("Authentication required. Please login again.");
  }

  const response = await fetch(
    `${API_URL}/admin/recruiters/${recruiterId}/documents/${type}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  handleSessionExpiry(response);

  if (!response.ok) {
    let message = "Unable to load recruiter document.";

    try {
      const result = await response.json();
      message = result.message || message;
    } catch {
      // Keep default error message
    }

    throw new Error(message);
  }

  return response.blob();
};

// Recruiter APIs (Backend integration pending)
export const getAllRecruiters = async () => {
  return adminRequest("/recruiters");
};

// Get Single Recruiter Details
export const getRecruiterById = async (recruiterId) => {
  return adminRequest(`/recruiters/${recruiterId}`);
};

export const getPendingRecruiters = async () => {
  return adminRequest("/recruiters/pending");
};

export const reviewRecruiter = async (recruiterId, data) => {
  return adminRequest(`/recruiters/${recruiterId}/review`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
};


// Candidate Management APIs

// Get All Candidates
export const getAllCandidates = async (params = {}) => {
  const query = new URLSearchParams(params).toString();

  return adminRequest(
    `/candidates${query ? `?${query}` : ""}`
  );
};

// Get Single Candidate Details
export const getCandidateById = async (candidateId) => {
  return adminRequest(`/candidates/${candidateId}`);
};

// Assign Project to Candidate
export const assignProjectToCandidate = async (
  candidateId,
  projectId,
  deadline
) => {
  return adminRequest(`/candidates/${candidateId}/assign-project`, {
    method: "PATCH",
    body: JSON.stringify({ projectId, deadline }),
  });
};

// Live AI Analysis for Candidate Profile
export const analyzeCandidateProfile = async (candidateId) => {
  return adminRequest(`/candidates/${candidateId}/ai-analysis`, {
    method: "POST",
  });
};

// =====================================
// Admin Job Management APIs
// =====================================

// Get All Jobs with search, status filter and pagination
export const getAllJobs = async (params = {}) => {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      queryParams.append(key, value);
    }
  });

  const query = queryParams.toString();

  return adminRequest(`/jobs${query ? `?${query}` : ""}`);
};

// Get Single Job Details
export const getJobById = async (jobId) => {
  return adminRequest(`/jobs/${jobId}`);
};

// =====================================
// Admin Project Management APIs
// =====================================

export const getAllProjects = async (params = {}) => {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      queryParams.append(key, value);
    }
  });

  const query = queryParams.toString();
  return adminRequest(`/projects${query ? `?${query}` : ""}`);
};

export const getProjectById = async (projectId) => {
  return adminRequest(`/projects/${projectId}`);
};

export const createProject = async (projectData) => {
  return adminRequest("/projects", {
    method: "POST",
    body: JSON.stringify(projectData),
  });
};

export const updateProject = async (projectId, projectData) => {
  return adminRequest(`/projects/${projectId}`, {
    method: "PUT",
    body: JSON.stringify(projectData),
  });
};

export const deleteProject = async (projectId) => {
  return adminRequest(`/projects/${projectId}`, {
    method: "DELETE",
  });
};

// =====================================
// Admin Plan Management  APIs
// =====================================

export const getAllPlans = async (params = {}) => {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      queryParams.append(key, value);
    }
  });

  const query = queryParams.toString();
  return adminRequest(`/plans${query ? `?${query}` : ""}`);
};

export const getPlanById = async (planId) => {
  return adminRequest(`/plans/${planId}`);
};

export const createPlan = async (planData) => {
  return adminRequest("/plans", {
    method: "POST",
    body: JSON.stringify(planData),
  });
};

export const updatePlan = async (planId, planData) => {
  return adminRequest(`/plans/${planId}`, {
    method: "PUT",
    body: JSON.stringify(planData),
  });
};

export const deletePlan = async (planId) => {
  return adminRequest(`/plans/${planId}`, {
    method: "DELETE",
  });
};

// =====================================
// Admin Project Feedback APIs
// =====================================

export const getSubmittedProjectsForFeedback = async () => {
  return adminRequest("/project-feedbacks");
};

export const addProjectSubmissionFeedback = async (
  candidateId,
  projectId,
  comment
) => {
  return adminRequest(`/project-feedbacks/${candidateId}/${projectId}`, {
    method: "POST",
    body: JSON.stringify({ comment }),
  });
};

// Admin Application Management APIs
// =====================================

// Get All Applications with search, status, sorting and pagination
export const getAdminApplications = async (params = {}) => {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      queryParams.append(key, value);
    }
  });

  const query = queryParams.toString();

  return adminRequest(
    `/applications${query ? `?${query}` : ""}`
  );
};

// =====================================
// Admin Mock Interview Management APIs
// =====================================

// Get candidate mock interview requests
export const getMockInterviewRequests = async (status = "Pending") => {
  const query = new URLSearchParams({ status }).toString();

  return adminRequest(`/mock-interviews/requests?${query}`);
};

// Get all mock interviews
export const getAllMockInterviews = async (status = "All") => {
  const query = new URLSearchParams({ status }).toString();

  return adminRequest(`/mock-interviews?${query}`);
};

// Approve or reject a candidate request
export const reviewMockInterviewRequest = async (
  interviewId,
  data
) => {
  return adminRequest(`/mock-interviews/${interviewId}/review`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
};

// Update, reschedule, complete or cancel an interview
export const updateMockInterview = async (
  interviewId,
  data
) => {
  return adminRequest(`/mock-interviews/${interviewId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
};

// Submit feedback for a completed interview
export const submitMockInterviewFeedback = async (
  interviewId,
  data
) => {
  return adminRequest(`/mock-interviews/${interviewId}/feedback`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
};

// =====================================
// Admin Payment Proof Management APIs
// =====================================

export const getAdminPayments = async () => {
  return adminRequest("/payments");
};

export const updateAdminPaymentStatus = async (paymentId, status) => {
  return adminRequest(`/payments/${paymentId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
};

// =====================================
// Admin Company Shortlist Request APIs
// =====================================

// Get all company shortlist requests with filters and pagination
export const getAdminShortlistRequests = async (params = {}) => {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      queryParams.append(key, value);
    }
  });

  const query = queryParams.toString();

  return adminRequest(
    `/shortlist-requests${query ? `?${query}` : ""}`
  );
};

// Approve company shortlist request
export const approveAdminShortlistRequest = async (
  requestId,
  message = ""
) => {
  return adminRequest(`/shortlist-requests/${requestId}/approve`, {
    method: "PATCH",
    body: JSON.stringify({ message }),
  });
};

// Reject company shortlist request
export const rejectAdminShortlistRequest = async (
  requestId,
  message = ""
) => {
  return adminRequest(`/shortlist-requests/${requestId}/reject`, {
    method: "PATCH",
    body: JSON.stringify({ message }),
  });
};

// Finally shortlist candidate after admin review
export const shortlistAdminRequest = async (
  requestId,
  message = ""
) => {
  return adminRequest(`/shortlist-requests/${requestId}/shortlist`, {
    method: "PATCH",
    body: JSON.stringify({ message }),
  });
};

// =====================================
// Admin Company Interview Request APIs
// =====================================

// Get all company interview requests with filters and pagination
export const getAdminInterviewRequests = async (params = {}) => {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      queryParams.append(key, value);
    }
  });

  const query = queryParams.toString();

  return adminRequest(
    `/interview-requests${query ? `?${query}` : ""}`
  );
};

// Approve company interview request and schedule interview
export const approveAdminInterviewRequest = async (
  requestId,
  interviewData
) => {
  return adminRequest(`/interview-requests/${requestId}/approve`, {
    method: "PATCH",
    body: JSON.stringify(interviewData),
  });
};

// Reject company interview request
export const rejectAdminInterviewRequest = async (
  requestId,
  message = ""
) => {
  return adminRequest(`/interview-requests/${requestId}/reject`, {
    method: "PATCH",
    body: JSON.stringify({ message }),
  });
};


// =====================================
// Admin Internship Request APIs
// =====================================

// Get all candidate internship requests with filters and pagination
export const getAdminInternshipRequests = async (params = {}) => {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      queryParams.append(key, value);
    }
  });

  const query = queryParams.toString();

  return adminRequest(
    `/internship-requests${query ? `?${query}` : ""}`
  );
};

// Approve internship request and assign internship details
export const approveAdminInternshipRequest = async (
  requestId,
  internshipData
) => {
  return adminRequest(`/internship-requests/${requestId}/approve`, {
    method: "PATCH",
    body: JSON.stringify(internshipData),
  });
};

// Reject candidate internship request
export const rejectAdminInternshipRequest = async (
  requestId,
  message = ""
) => {
  return adminRequest(`/internship-requests/${requestId}/reject`, {
    method: "PATCH",
    body: JSON.stringify({ message }),
  });
};
