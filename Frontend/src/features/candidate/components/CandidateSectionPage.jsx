
import CandidateSidebar from "./CandidateSidebar";
import CandidateHeader from "./CandidateHeader";
import "./CandidateDashboard.css";

function CandidateSectionPage({ title, description, children }) {
  return (
    <div className="candidate-dashboard-layout">
      <CandidateSidebar />

      <main className="candidate-dashboard-main">
        <CandidateHeader />

        <div className="candidate-dashboard-content">
          <div className="candidate-section-intro">
            <div>
              <p className="candidate-section-eyebrow">
                CANDIDATE WORKSPACE
              </p>
              <h2>{title}</h2>
              <p>{description}</p>
            </div>
          </div>

          {children}
        </div>
      </main>
    </div>
  );
}

export default CandidateSectionPage;
