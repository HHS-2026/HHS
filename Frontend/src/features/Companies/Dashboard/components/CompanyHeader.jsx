import { useLocation } from "react-router-dom";
import "../styles/CompanyDashboardPage.css";

function CompanyHeader() {
  const location = useLocation();

  const getPageTitle = () => {
    if (location.pathname === "/company/dashboard") {
      return "Dashboard";
    }

    if (location.pathname === "/company/jobs") {
      return "My Jobs";
    }

    if (location.pathname === "/company/applications") {
      return "Applications";
    }

    if (location.pathname === "/company/messages") {
      return "Messages";
    }

    if (location.pathname === "/company/payment") {
      return "Payment";
    }

    if (location.pathname === "/company/profile") {
      return "Company Profile";
    }

    return "Company Workspace";
  };

  return (
    <header className="company-header">
      <div className="company-header-title">
        <p>COMPANY WORKSPACE</p>
        <h1>{getPageTitle()}</h1>
      </div>

      <div className="company-header-right">
        <div className="company-header-user">
          <div className="company-header-avatar">
            C
          </div>

          <div className="company-header-user-info">
            <strong>Company Account</strong>
            <span>Company</span>
          </div>
        </div>
      </div>
    </header>
  );
}

export default CompanyHeader;