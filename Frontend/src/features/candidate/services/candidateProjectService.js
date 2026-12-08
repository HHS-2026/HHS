
const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function projectRequest(path, options = {}) {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  const response = await fetch(`${API_URL}/candidate-projects${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const responseText = await response.text();

  let result;

  try {
    result = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error("Server returned an unreadable response.");
  }

  if (!response.ok) {
    throw new Error(
      result.message || "Candidate project request failed."
    );
  }

  return result.data ?? result;
}

// Get all candidate projects
export function getMyProjects() {
  return projectRequest("");
}

// Add new project
export function createMyProject(projectData) {
  return projectRequest("", {
    method: "POST",
    body: JSON.stringify(projectData),
  });
}

// Update project
export function updateMyProject(projectId, projectData) {
  return projectRequest(`/${projectId}`, {
    method: "PUT",
    body: JSON.stringify(projectData),
  });
}

// Delete project
export function deleteMyProject(projectId) {
  return projectRequest(`/${projectId}`, {
    method: "DELETE",
  });
}
