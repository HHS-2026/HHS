
import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Authentication config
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

// ==========================================
// COMPANY APIs
// ==========================================

// Submit recommendation for a hired candidate
export const createRecommendation = async (data) => {
  const response = await axios.post(
    `${API_URL}/recommendations`,
    data,
    getAuthConfig()
  );

  return response.data;
};

// Get recommendations submitted by company
export const getSentRecommendations = async () => {
  const response = await axios.get(
    `${API_URL}/recommendations/sent`,
    getAuthConfig()
  );

  return response.data;
};

// ==========================================
// CANDIDATE APIs
// ==========================================

// Get recommendations received by candidate
export const getMyRecommendations = async () => {
  const response = await axios.get(
    `${API_URL}/recommendations/my`,
    getAuthConfig()
  );

  return response.data;
};

// Approve or reject recommendation
export const respondToRecommendation = async (
  recommendationId,
  decision
) => {
  const response = await axios.patch(
    `${API_URL}/recommendations/${recommendationId}/respond`,
    { decision },
    getAuthConfig()
  );

  return response.data;
};

// Hide or restore an approved recommendation
export const updateRecommendationVisibility = async (
  recommendationId,
  isPublic
) => {
  const response = await axios.patch(
    `${API_URL}/recommendations/${recommendationId}/visibility`,
    { isPublic },
    getAuthConfig()
  );

  return response.data;
};

// Remove recommendation from candidate's dashboard
export const removeRecommendation = async (recommendationId) => {
  const response = await axios.patch(
    `${API_URL}/recommendations/${recommendationId}/remove`,
    {},
    getAuthConfig()
  );

  return response.data;
};

// ==========================================
// PUBLIC PROFILE API
// ==========================================

// Get only approved and public recommendations
export const getPublicRecommendations = async (candidateId) => {
  const response = await axios.get(
    `${API_URL}/recommendations/public/${candidateId}`
  );

  return response.data;
};
