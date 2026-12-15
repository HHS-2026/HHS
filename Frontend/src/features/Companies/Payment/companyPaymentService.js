const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function companyPaymentRequest(path, options = {}) {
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

  const responseText = await response.text();
  let result;

  try {
    result = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error("Server returned an unreadable response.");
  }

  if (!response.ok) {
    throw new Error(result.message || "Company payment request failed.");
  }

  return result.data ?? result;
}

export async function getCompanyPlansPublic() {
  const response = await fetch(`${API_URL}/plans?type=Companies`);
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || "Unable to load company plans.");
  }

  return Array.isArray(result.data) ? result.data : [];
}

export function getMyCompanyPayments() {
  return companyPaymentRequest("/companies/payments");
}

export async function saveCompanyPayment({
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

  const response = await fetch(`${API_URL}/companies/payments`, {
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

export function deleteCompanyPayment(paymentId) {
  return companyPaymentRequest(`/companies/payments/${paymentId}`, {
    method: "DELETE",
  });
}
