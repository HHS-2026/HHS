const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function messageApiRequest(path, options = {}) {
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

  return result;
}

// ==========================================
// ADMIN MESSAGING
// ==========================================

export async function getAdminMessageUsers() {
  const res = await messageApiRequest("/admin/users");
  return res.data ?? [];
}

export async function getAdminConversationMessages(conversationId) {
  const res = await messageApiRequest(
    `/admin/conversations/${conversationId}/messages`
  );
  return res.data ?? [];
}

export async function sendAdminMessageToCandidate(candidateId, content) {
  const res = await messageApiRequest(
    `/admin/conversations/candidate/${candidateId}`,
    {
      method: "POST",
      body: JSON.stringify({ content }),
    }
  );
  return {
    message: res.data,
    conversationId: res.conversationId || res.data?.conversation || null,
  };
}

export async function getAdminMessageCompanies() {
  const res = await messageApiRequest("/admin/companies");
  return res.data ?? [];
}

export async function sendAdminMessageToCompany(companyId, content) {
  const res = await messageApiRequest(
    `/admin/conversations/company/${companyId}`,
    {
      method: "POST",
      body: JSON.stringify({ content }),
    }
  );
  return {
    message: res.data,
    conversationId: res.conversationId || res.data?.conversation || null,
  };
}

// ==========================================
// COMPANY MESSAGING
// ==========================================

export async function getCompanyMessageContacts() {
  const res = await messageApiRequest("/company/contacts");
  return res.data ?? [];
}

export async function getCompanyConversationMessages(conversationId) {
  const res = await messageApiRequest(
    `/company/conversations/${conversationId}/messages`
  );
  return res.data ?? [];
}

export async function sendCompanyMessageToCandidate(candidateId, content) {
  const res = await messageApiRequest(
    `/company/conversations/candidate/${candidateId}`,
    {
      method: "POST",
      body: JSON.stringify({ content }),
    }
  );
  return {
    message: res.data,
    conversationId: res.conversationId || res.data?.conversation || null,
  };
}

export async function replyCompanyToConversation(conversationId, content) {
  const res = await messageApiRequest(
    `/company/conversations/${conversationId}/reply`,
    {
      method: "POST",
      body: JSON.stringify({ content }),
    }
  );
  return {
    message: res.data,
    conversationId: res.conversationId || res.data?.conversation || null,
  };
}

// ==========================================
// ASSISTANCE -> ADMIN
// ==========================================

export async function sendAssistanceMessage(content) {
  const res = await messageApiRequest("/assistance", {
    method: "POST",
    body: JSON.stringify({ content }),
  });
  return {
    message: res.data,
    conversationId: res.conversationId || res.data?.conversation || null,
    notice: res.message || "Your message has been sent to HHS Support.",
  };
}
