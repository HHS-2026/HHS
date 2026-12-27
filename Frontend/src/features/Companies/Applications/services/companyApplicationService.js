
import axios from "axios";
import { handleSessionExpiry } from "../../../../utils/handleSessionExpiry";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  const companyApi = axios.create();

companyApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      handleSessionExpiry(error.response);
    }

    return Promise.reject(error);
  }
);

// Authentication configuration
const getAuthConfig = () => {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Authentication token not found. Please login again.");
  }

  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

// Get applications received by the logged-in company
export const getReceivedApplications = async (params = {}) => {
  const response = await companyApi.get(
    `${API_URL}/applications/received`,
    {
      ...getAuthConfig(),
      params,
    }
  );

  return response.data;
};

// Update application status
export const updateApplicationStatus = async (
  applicationId,
  status
) => {
  const response = await companyApi.patch(
    `${API_URL}/applications/${applicationId}/status`,
    { status },
    getAuthConfig()
  );

  return response.data;
};


 
// Add or update feedback on a candidate's application
export const updateApplicationFeedback = async (
  applicationId,
  message
) => {
  const response = await companyApi.patch(
    `${API_URL}/applications/${applicationId}/feedback`,
    { message },
    getAuthConfig()
  );

  return response.data;
};


// Schedule an interview for an applicant
export const scheduleCompanyInterview = async (
  applicationId,
  interviewData
) => {
  const response = await companyApi.post(
    `${API_URL}/interviews/company/${applicationId}`,
    interviewData,
    getAuthConfig()
  );

  return response.data;
};

// Get all interviews scheduled by the company
export const getCompanyInterviews = async () => {
  const response = await companyApi.get(
    `${API_URL}/interviews/company`,
    getAuthConfig()
  );

  return response.data;
};

// Update interview: approve reschedule, set new date,
// cancel interview or mark it completed
export const updateCompanyInterview = async (
  interviewId,
  data
) => {
  const response = await companyApi.patch(
    `${API_URL}/interviews/company/${interviewId}`,
    data,
    getAuthConfig()
  );

  return response.data;
};

// Send a request to HHS Admin to shortlist a candidate
export const createCompanyShortlistRequest = async (applicationId) => {
  const response = await companyApi.post(
    `${API_URL}/companies/shortlist-requests`,
    { applicationId },
    getAuthConfig()
  );

  return response.data;
};
// Send a request to HHS Admin to conduct an interview
export const createCompanyInterviewRequest = async (applicationId) => {
  const response = await companyApi.post(
    `${API_URL}/companies/interview-requests`,
    { applicationId },
    getAuthConfig()
  );

  return response.data;
};

// Get interview requests submitted by the logged-in company
export const getMyCompanyInterviewRequests = async () => {
  const response = await companyApi.get(
    `${API_URL}/companies/interview-requests`,
    getAuthConfig()
  );

  return response.data;
};
// Get shortlist requests submitted by the logged-in company
export const getMyCompanyShortlistRequests = async () => {
  const response = await companyApi.get(
    `${API_URL}/companies/shortlist-requests`,
    getAuthConfig()
  );

  return response.data;
};