
import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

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
  const response = await axios.get(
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
  const response = await axios.patch(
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
  const response = await axios.patch(
    `${API_URL}/applications/${applicationId}/feedback`,
    { message },
    getAuthConfig()
  );

  return response.data;
};
