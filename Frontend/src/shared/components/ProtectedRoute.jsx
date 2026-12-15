
import { useEffect } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import "./ProtectedRoute.css";

function getTokenExpiry(token) {
  try {
    const payloadPart = token.split(".")[1];

    if (!payloadPart) return null;

    const base64 = payloadPart
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const padded = base64.padEnd(
      Math.ceil(base64.length / 4) * 4,
      "="
    );

    const payload = JSON.parse(atob(padded));

    return typeof payload.exp === "number"
      ? payload.exp * 1000
      : null;
  } catch {
    return null;
  }
}

function ProtectedRoute({ children, allowedRole }) {
  const navigate = useNavigate();

  const token = sessionStorage.getItem("token");
  const storedUser = sessionStorage.getItem("user");

  const expiresAt = token ? getTokenExpiry(token) : null;

  const isTokenValid = Boolean(
    token && expiresAt && expiresAt > Date.now()
  );

  let user = null;

  try {
    user = storedUser ? JSON.parse(storedUser) : null;
  } catch {
    user = null;
  }

  // Automatically redirect when JWT expires
  useEffect(() => {
    if (!isTokenValid) {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");
      return;
    }

    const remainingTime = expiresAt - Date.now();

    const timer = window.setTimeout(() => {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");

      navigate("/login", { replace: true });
    }, remainingTime);

    return () => window.clearTimeout(timer);
  }, [token, isTokenValid, expiresAt, navigate]);

  if (!isTokenValid) {
    return <Navigate to="/login" replace />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    return (
      <div className="auth-required">
        <div className="auth-required-card">
          <h2>Access Denied</h2>
          <p>You are not authorized to access this page.</p>

          <Link to="/" className="auth-required-btn">
            Go to Home
          </Link>
        </div>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
