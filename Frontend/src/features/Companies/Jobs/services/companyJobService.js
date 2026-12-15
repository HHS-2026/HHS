
import axios from "axios";

import { handleSessionExpiry } from "../../../../utils/handleSessionExpiry";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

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

// Get authentication token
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

// Get all jobs belonging to the logged-in company
export const getMyJobs = async () => {
  const response = await companyApi.get(
    `${API_URL}/jobs/my-jobs`,
    getAuthConfig()
  );

  return response.data;
};

// Create a new job
export const createJob = async (jobData) => {
  const response = await companyApi.post(
    `${API_URL}/jobs`,
    jobData,
    getAuthConfig()
  );

  return response.data;
};

export const publishJob = async (jobId) => {
  const response = await companyApi.patch(
    `${API_URL}/jobs/${jobId}/publish`,
    {},
    getAuthConfig()
  );

  return response.data;
};
