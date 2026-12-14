import { handleSessionExpiry } from "../../../utils/handleSessionExpiry";
const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function candidateRequest(path, options = {}) {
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
  }
);
handleSessionExpiry(response);

  const responseText = await response.text();

let result;

try {
  result = responseText ? JSON.parse(responseText) : {};
} catch {
  throw new Error("Server returned an unreadable response.");
}

  if (!response.ok) {
    console.error("Backend response:", result);
    console.error("Validation errors:", result.errors);

    const details = Array.isArray(result.errors)
      ? result.errors.join("\n")
      : "";

    throw new Error(
      details
        ? `${result.message}\n${details}`
        : result.message || "Candidate request failed."
    );
  }

  return result.data ?? result;
}

export function getMyCandidateProfile() {
  return candidateRequest("/candidates/me");
}

export function getMyDashboardSummary() {
  return candidateRequest("/candidates/dashboard");
}

export function getMyAssignedProjects() {
  return candidateRequest("/candidates/assigned-projects");
}

export function updateAssignedProjectFeedbackVisibility(projectId, decision) {
  return candidateRequest(
    `/candidates/assigned-projects/${projectId}/feedback-visibility`,
    {
      method: "PATCH",
      body: JSON.stringify({ decision }),
    }
  );
}

export async function submitAssignedProject(
  projectId,
  { link, zipFile, images }
) {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  const formData = new FormData();

  if (link) {
    formData.append("link", link);
  }

  if (zipFile) {
    formData.append("sourceCodeZip", zipFile);
  }

  for (const file of images || []) {
    formData.append("images", file);
  }

  const response = await fetch(
    `${API_URL}/candidates/assigned-projects/${projectId}/submit`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }
  );
   handleSessionExpiry(response);

  const responseText = await response.text();
  let result;
  try {
    result = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error("Server returned an unreadable response.");
  }

  if (!response.ok) {
    throw new Error(result.message || "Project submission failed.");
  }

  return result;
}

export function saveCandidateProfile(profileData) {
  return candidateRequest("/candidates/profile", {
    method: "PUT",
    body: JSON.stringify(profileData),
  });
}



export async function uploadCandidatePhoto(file) {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  const formData = new FormData();
  formData.append("photo", file);

  const response = await fetch(`${API_URL}/candidates/photo`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
   handleSessionExpiry(response);

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || "Candidate photo upload failed."
    );
  }

  return result.data ?? result;
}

export async function uploadCandidateResume(file) {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  const formData = new FormData();
  formData.append("resume", file);

  const response = await fetch(`${API_URL}/candidates/resume`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
   handleSessionExpiry(response);

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || "Candidate resume upload failed."
    );
  }

  return result.data ?? result;
}

export function publishCandidateProfile() {
  return candidateRequest("/candidates/publish", {
    method: "PATCH",
  });
}


// Submit a support complaint
export function createSupportTicket(ticketData) {
  return candidateRequest("/support/tickets", {
    method: "POST",
    body: JSON.stringify(ticketData),
  });
}

// Get logged-in candidate's support tickets
export function getMySupportTickets() {
  return candidateRequest("/support/my-tickets");
}

// Get public candidate plans
export async function getCandidatePlansPublic() {
  const response = await fetch(`${API_URL}/plans?type=Candidate`);
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || "Unable to load candidate plans.");
  }

  return Array.isArray(result.data) ? result.data : [];
}

// Get logged-in candidate's saved payment screenshots
export function getMyPayments() {
  return candidateRequest("/candidates/payments");
}

// Upload and save a payment screenshot
export async function saveCandidatePayment({
  planId,
  planTitle,
  paymentMethod,
  screenshot,
}) {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  const formData = new FormData();
  formData.append("paymentMethod", paymentMethod);
  if (planId) {
    formData.append("planId", planId);
  }
  if (planTitle) {
    formData.append("planTitle", planTitle);
  }
  formData.append("screenshot", screenshot);

  const response = await fetch(`${API_URL}/candidates/payments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const responseText = await response.text();
  let result;

  try {
    result = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error("Server returned an unreadable response.");
  }

  if (!response.ok) {
    throw new Error(result.message || "Payment proof upload failed.");
  }

  return result;
}

// Delete a pending payment screenshot
export function deleteCandidatePayment(paymentId) {
  return candidateRequest(`/candidates/payments/${paymentId}`, {
    method: "DELETE",
  });
}
