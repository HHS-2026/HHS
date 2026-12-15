import CandidateSidebar from "../components/CandidateSidebar";
import CandidateHeader from "../components/CandidateHeader";
import "../components/CandidateDashboard.css";

const CandidateLayout = ({ children }) => {
  return (
    <div className="candidate-dashboard-layout">
      <CandidateSidebar />

      <main className="candidate-dashboard-main">
        <CandidateHeader />

        <div className="candidate-dashboard-content">
          {children}
        </div>
      </main>
    </div>
  );
};

export default CandidateLayout;