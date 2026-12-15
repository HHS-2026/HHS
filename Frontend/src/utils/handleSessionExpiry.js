export function handleSessionExpiry(response) {
  if (response.status !== 401) {
    return;
  }

  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");

  window.location.replace("/login?session=expired");
}