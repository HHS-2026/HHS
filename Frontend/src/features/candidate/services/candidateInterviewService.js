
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

// Get candidate's interview invitations
export const getMyInterviews = async () => {
  const response = await axios.get(
    `${API_URL}/interviews/candidate`,
    getAuthConfig()
  );

  return response.data;
};

// Candidate responds to an interview invitation
export const respondToInterview = async (interviewId, data) => {
  const response = await axios.patch(
    `${API_URL}/interviews/candidate/${interviewId}/respond`,
    data,
    getAuthConfig()
  );

  return response.data;
};
