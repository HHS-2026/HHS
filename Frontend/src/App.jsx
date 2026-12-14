
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import CandidateProfilePage from '../src/features/candidate/pages/CandidateProfilePage'
import Login from '../src/features/public/auth/pages/Login'
import SignUp from "../src/features/public/auth/pages/SignUp"
import CompanyProfilePage from '../src/features/Companies/Profile/CompanyProfilePage'

import AdminDashboardPage from '../src/features/admin/pages/AdminDashboardPage'
import AdminCompaniesPage from '../src/features/admin/pages/AdminCompaniesPage'
import AdminCompanyDetailsPage from '../src/features/admin/pages/AdminCompanyDetailsPage'
import AdminRecruitersPage from '../src/features/admin/pages/AdminRecruitersPage'
import AdminRecruiterDetailsPage from '../src/features/admin/pages/AdminRecruiterDetailsPage'
import AdminCandidatesPage from '../src/features/admin/pages/AdminCandidatesPage'
import AdminCandidateDetailsPage from '../src/features/admin/pages/AdminCandidateDetailsPage'
import CompanyJobsPage from '../src/features/Companies/Jobs/pages/CompanyJobsPage'
import CreateJobPage from '../src/features/Companies/Jobs/pages/CreateJobPage'
import AdminJobsPage from "./features/admin/pages/AdminJobsPage"
import AdminJobDetailsPage from "./features/admin/pages/AdminJobDetailsPage"
import AdminProjectsPage from "./features/admin/pages/AdminProjectsPage";
import AdminPlansPage from "./features/admin/pages/AdminPlansPage";
import { ROUTES } from '../src/routes'
import ProtectedRoute from "./shared/components/ProtectedRoute"
import AdminApplicationsPage from "./features/admin/pages/AdminApplicationsPage"
import AdminProjectFeedbackPage from "./features/admin/pages/AdminProjectFeedbackPage"
import CandidateDashboardPage from "./features/candidate/pages/CandidateDashboardPage"
import CandidateResumePage from "./features/candidate/pages/CandidateResumePage"
import CandidateProjectsPage from "./features/candidate/pages/CandidateProjectsPage"
import CompanyProjectsPage from "./features/candidate/pages/CompanyProjectsPage"
import CandidateMessagesPage from "./features/candidate/pages/CandidateMessagesPage"
import CandidateAccountPage from "./features/candidate/pages/CandidateAccountPage"
import CandidateJobsPage from "./features/candidate/pages/CandidateJobsPage";
import MyApplicationsPage from "./features/candidate/pages/MyApplicationsPage";
import JobDetailsPage from "./features/candidate/pages/JobDetailsPage";
import CompanyApplicationsPage from "./features/Companies/Applications/pages/CompanyApplicationsPage";
import CandidateRecommendationsPage from "./features/candidate/pages/CandidateRecommendationsPage";
import CompanyDashboardPage from "./features/Companies/Dashboard/pages/CompanyDashboardPage";
import CompanyLayout from "./features/Companies/Dashboard/layout/CompanyLayout";
function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Authentication */}
        <Route
          path={ROUTES.login}
          element={<Login />}
        />

        <Route
          path={ROUTES.signup}
          element={<SignUp />}
        />

        {/* Candidate Profile */}
        <Route
          path={ROUTES.candidateProfile}
          element={
            <ProtectedRoute allowedRole="candidate">
              <CandidateProfilePage />
            </ProtectedRoute>
          }
        />

        {/* Candidate Dashboard */}
        <Route
          path={ROUTES.candidateDashboard}
          element={
            <ProtectedRoute allowedRole="candidate">
              <CandidateDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate/dashboard/resume"
          element={
            <ProtectedRoute allowedRole="candidate">
              <CandidateResumePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate/dashboard/projects"
          element={
            <ProtectedRoute allowedRole="candidate">
              <CandidateProjectsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate/dashboard/company-projects"
          element={
            <ProtectedRoute allowedRole="candidate">
              <CompanyProjectsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate/dashboard/messages"
          element={
            <ProtectedRoute allowedRole="candidate">
              <CandidateMessagesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate/dashboard/account"
          element={
            <ProtectedRoute allowedRole="candidate">
              <CandidateAccountPage />
            </ProtectedRoute>
          }
        />

        {/* Candidate Jobs */}
<Route
  path={ROUTES.candidateJobs}
  element={
    <ProtectedRoute allowedRole="candidate">
      <CandidateJobsPage />
    </ProtectedRoute>
  }
/>

{/* Candidate Job Details */}
<Route
  path="/candidate/dashboard/jobs/:id"
  element={
    <ProtectedRoute allowedRole="candidate">
      <JobDetailsPage />
    </ProtectedRoute>
  }
/>

{/* Candidate Recommendations */}
<Route
  path={ROUTES.candidateRecommendations}
  element={
    <ProtectedRoute allowedRole="candidate">
      <CandidateRecommendationsPage />
    </ProtectedRoute>
  }
/>

{/* Candidate My Applications */}
<Route
  path={ROUTES.candidateApplications}
  element={
    <ProtectedRoute allowedRole="candidate">
      <MyApplicationsPage />
    </ProtectedRoute>
  }
/>


{/* Company Routes */}
<Route
  element={
    <ProtectedRoute allowedRole="company">
      <CompanyLayout />
    </ProtectedRoute>
  }
>
  {/* Company Dashboard */}
  <Route
    path={ROUTES.companyDashboard}
    element={<CompanyDashboardPage />}
  />

  {/* Company Profile */}
  <Route
    path={ROUTES.companyProfile}
    element={<CompanyProfilePage />}
  />

  {/* Company Jobs */}
  <Route
    path={ROUTES.companyJobs}
    element={<CompanyJobsPage />}
  />

  {/* Create Job */}
  <Route
    path={ROUTES.companyCreateJob}
    element={<CreateJobPage />}
  />

  {/* Company Applications */}
  <Route
    path={ROUTES.companyApplications}
    element={<CompanyApplicationsPage />}
  />
</Route>


        {/* Admin Routes */}
        <Route
          path={ROUTES.adminDashboard}
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/companies"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminCompaniesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/companies/:id"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminCompanyDetailsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.adminRecruiters}
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminRecruitersPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/recruiters/:id"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminRecruiterDetailsPage />
            </ProtectedRoute>
          }
        />

        {/* Admin Candidate Management */}
        <Route
          path={ROUTES.adminCandidates}
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminCandidatesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.adminCandidateDetails}
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminCandidateDetailsPage />
            </ProtectedRoute>
          }
        />

        {/* Admin Job Management */}
        <Route
          path={ROUTES.adminJobs}
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminJobsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.adminJobDetails}
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminJobDetailsPage />
            </ProtectedRoute>
          }
        />

        {/* Admin Applications */}
        <Route
          path={ROUTES.adminApplications}
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminApplicationsPage />
            </ProtectedRoute>
          }
        />

        {/* Unknown Routes */}
        <Route
          path="*"
          element={<Navigate to={ROUTES.login} replace />}
        />
   
{/* Admin Projects */}
<Route
  path={ROUTES.adminProjects}
  element={
    <ProtectedRoute allowedRole="admin">
      <AdminProjectsPage />
    </ProtectedRoute>
  }
/>

{/* Admin Project Feedback */}
<Route
  path={ROUTES.adminProjectFeedback}
  element={
    <ProtectedRoute allowedRole="admin">
      <AdminProjectFeedbackPage />
    </ProtectedRoute>
  }
/>

{/* Admin Plans */}
<Route
  path={ROUTES.adminPlans}
  element={
    <ProtectedRoute allowedRole="admin">
      <AdminPlansPage />
    </ProtectedRoute>
  }
/>


      </Routes>
    </BrowserRouter>
  )
}

export default App
