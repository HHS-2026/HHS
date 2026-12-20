
import { handleSessionExpiry } from "../../../utils/handleSessionExpiry";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function internshipRequest(path, options = {}) {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  handleSessionExpiry(response);

  const responseText = await response.text();
  let result;

  try {
    result = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error("Server returned an unreadable response.");
  }

  if (!response.ok) {
    throw new Error(
      result.message || "Internship request failed."
    );
  }

  return result.data ?? result;
}

// Get candidate's internship requests
export function getMyInternshipRequests() {
  return internshipRequest("/candidates/internship-requests");
}

// Submit a new internship request
export function requestInternship() {
  return internshipRequest("/candidates/internship-requests", {
    method: "POST",
  });
}

// Get candidate's approved/assigned internships
export function getMyInternships() {
  return internshipRequest("/candidates/internships");
}
