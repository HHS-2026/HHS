
import CandidateSectionPage from "../components/CandidateSectionPage";

function CompanyProjectsPage() {
  return (
    <CandidateSectionPage
      title="Projects by Company"
      description="View projects assigned to you through HHS."
    >
      <div className="candidate-section-panel">
        <div className="candidate-section-panel-heading">
          <div>
            <h3>Assigned Projects</h3>
            <p>Your HHS-assigned projects will appear here.</p>
          </div>
          <span className="candidate-status-badge">HHS Projects</span>
        </div>

        <div className="candidate-empty-state">
          <span className="candidate-empty-icon">▣</span>
          <h3>No assigned projects to display</h3>
          <p>
            When projects are assigned to your account, you will
            be able to view their details and progress here.
          </p>
        </div>
      </div>
    </CandidateSectionPage>
  );
}

export default CompanyProjectsPage;
