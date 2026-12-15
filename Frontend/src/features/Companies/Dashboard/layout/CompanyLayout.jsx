
import { Outlet } from "react-router-dom";
import CompanySidebar from "../components/CompanySidebar";
import CompanyHeader from "../components/CompanyHeader";
import "../styles/CompanyDashboardPage.css";

function CompanyLayout() {
  return (
    <div className="company-dashboard-layout">
      <CompanySidebar />

      <main className="company-dashboard-main">
        <CompanyHeader />
        <Outlet />
      </main>
    </div>
  );
}

export default CompanyLayout;
