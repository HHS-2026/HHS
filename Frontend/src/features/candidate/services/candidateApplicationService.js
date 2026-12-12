
import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const getAuthConfig = () => {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Please login to continue.");
  }

  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

// Apply for a job
export const applyForJob = async (jobId, coverLetter = "") => {
  const response = await axios.post(
    `${API_URL}/applications`,
    {
      jobId,
      coverLetter,
    },
    getAuthConfig()
  );

  return response.data;
};

// Get candidate's applications
export const getMyApplications = async () => {
  const response = await axios.get(
    `${API_URL}/applications/my-applications`,
    getAuthConfig()
  );

  return response.data;
};
