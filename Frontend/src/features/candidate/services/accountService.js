const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function accountRequest(path, options = {}) {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  const response = await fetch(`${API_URL}${path}`, {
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
    throw new Error(result.message || "Account request failed.");
  }

  return result.data ?? result;
}

// Change candidate password
export function changeMyPassword(currentPassword, newPassword) {
  return accountRequest("/auth/change-password", {
    method: "PATCH",
    body: JSON.stringify({
      currentPassword,
      newPassword,
    }),
  });
}

// Get candidate privacy settings
export async function getMyPrivacySettings() {
  return accountRequest("/candidates/me", {
    method: "GET",
  });
}

// Update candidate privacy settings
export async function updateMyPrivacySettings(settings) {
  return accountRequest("/candidates/privacy-settings", {
    method: "PATCH",
    body: JSON.stringify(settings),
  });
}


// Get notification settings
export async function getMyNotificationSettings() {
  return accountRequest("/candidates/notification-settings", {
    method: "GET",
  });
}

// Update notification settings
export async function updateMyNotificationSettings(settings) {
  return accountRequest("/candidates/notification-settings", {
    method: "PATCH",
    body: JSON.stringify(settings),
  });
}

// Export candidate account data
export async function exportMyData() {
  return accountRequest("/candidates/export-data", {
    method: "GET",
  });
}

export async function deleteMyAccount() {
  return accountRequest("/candidates/delete-account", {
    method: "DELETE",
  });
}
