
import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const getAuthConfig = () => {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Please login to view available jobs.");
  }

  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

// Get published jobs
export const getCandidateJobs = async (params = {}) => {
  const response = await axios.get(
    `${API_URL}/candidate/jobs`,
    {
      ...getAuthConfig(),
      params,
    }
  );

  return response.data;
};

// Get single job details
export const getCandidateJobDetails = async (jobId) => {
  const response = await axios.get(
    `${API_URL}/candidate/jobs/${jobId}`,
    getAuthConfig()
  );

  return response.data;
};
