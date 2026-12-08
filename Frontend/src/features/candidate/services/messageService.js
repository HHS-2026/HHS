
const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function messageRequest(path, options = {}) {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  const response = await fetch(`${API_URL}/messages${path}`, {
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
    throw new Error(result.message || "Message request failed.");
  }

  return result.data ?? result;
}

// Get candidate conversations
export function getMyConversations() {
  return messageRequest("/candidate/conversations");
}

// Get messages of selected conversation
export function getConversationMessages(conversationId) {
  return messageRequest(
    `/candidate/conversations/${conversationId}/messages`
  );
}

// Reply to admin
export function replyToAdmin(conversationId, content) {
  return messageRequest(
    `/candidate/conversations/${conversationId}/reply`,
    {
      method: "POST",
      body: JSON.stringify({ content }),
    }
  );
}
