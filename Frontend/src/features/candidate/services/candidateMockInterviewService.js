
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

// Submit a new mock interview request
export const createMockInterviewRequest = async (data) => {
  const response = await axios.post(
    `${API_URL}/mock-interviews/requests`,
    data,
    getAuthConfig()
  );

  return response.data;
};

// Get candidate's mock interview history
export const getMyMockInterviews = async () => {
  const response = await axios.get(
    `${API_URL}/mock-interviews/my`,
    getAuthConfig()
  );

  return response.data;
};

// Accept, decline or request reschedule
export const respondToMockInterview = async (interviewId, data) => {
  const response = await axios.patch(
    `${API_URL}/mock-interviews/${interviewId}/respond`,
    data,
    getAuthConfig()
  );

  return response.data;
};
