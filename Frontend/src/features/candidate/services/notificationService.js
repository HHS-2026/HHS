
const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function notificationRequest(path, options = {}) {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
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
    throw new Error(result.message || "Notification request failed.");
  }

  return result.data ?? result;
}

// Get notifications
export async function getMyNotifications(page = 1, limit = 20) {
  return notificationRequest(
    `/notifications?page=${page}&limit=${limit}`,
    { method: "GET" }
  );
}

// Mark one notification as read
export async function markNotificationAsRead(notificationId) {
  return notificationRequest(
    `/notifications/${notificationId}/read`,
    { method: "PATCH" }
  );
}

// Mark all notifications as read
export async function markAllNotificationsAsRead() {
  return notificationRequest("/notifications/read-all", {
    method: "PATCH",
  });
}