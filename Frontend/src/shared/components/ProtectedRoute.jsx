import { Link } from "react-router-dom";
import "./ProtectedRoute.css";

function ProtectedRoute({ children, allowedRole }) {
  const token = sessionStorage.getItem("token");

  // User login nahi hai
  if (!token) {
    return (
      <div className="auth-required">
        <div className="auth-r\equired-card">
          <h2>You are not logged in</h2>

          <p>
            Please login to your account to access this page.
          </p>

          <Link to="/login" className="auth-required-btn">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  // Optional role check
  const storedUser = sessionStorage.getItem("user");
  const user = storedUser ? JSON.parse(storedUser) : null;

  if (allowedRole && user && user.role !== allowedRole) {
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