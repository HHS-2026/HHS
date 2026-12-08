
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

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
  const response = await axios.get(
    `${API_URL}/jobs/my-jobs`,
    getAuthConfig()
  );

  return response.data;
};

// Create a new job
export const createJob = async (jobData) => {
  const response = await axios.post(
    `${API_URL}/jobs`,
    jobData,
    getAuthConfig()
  );

  return response.data;
};

export const publishJob = async (jobId) => {
  const response = await axios.patch(
    `${API_URL}/jobs/${jobId}/publish`,
    {},
    getAuthConfig()
  );

  return response.data;
};
