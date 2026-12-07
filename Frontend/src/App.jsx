
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import CandidateProfilePage from '../src/features/candidate/pages/CandidateProfilePage'
import Login from '../src/features/public/auth/pages/Login'
import SignUp from "../src/features/public/auth/pages/SignUp";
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
import AdminJobsPage from "./features/admin/pages/AdminJobsPage";
import AdminJobDetailsPage from "./features/admin/pages/AdminJobDetailsPage";
import AdminProjectsPage from "./features/admin/pages/AdminProjectsPage";
import AdminPlansPage from "./features/admin/pages/AdminPlansPage";
import { ROUTES } from '../src/routes'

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
          element={<CandidateProfilePage />}
        />

        {/* Company Profile */}
        <Route
          path={ROUTES.companyProfile}
          element={<CompanyProfilePage />}
        />

        {/* Admin Routes */}
        <Route
          path={ROUTES.adminDashboard}
          element={<AdminDashboardPage />}
        />

        <Route
          path="/admin/companies"
          element={<AdminCompaniesPage />}
        />

        <Route
          path="/admin/companies/:id"
          element={<AdminCompanyDetailsPage />}
        />

        <Route
          path={ROUTES.adminRecruiters}
          element={<AdminRecruitersPage />}
        />

        <Route
          path="/admin/recruiters/:id"
          element={<AdminRecruiterDetailsPage />}
        />

        {/* Candidate Management */}
<Route
  path={ROUTES.adminCandidates}
  element={<AdminCandidatesPage />}
/>

<Route
  path={ROUTES.adminCandidateDetails}
  element={<AdminCandidateDetailsPage />}
/>

        {/* Unknown Routes */}
        <Route
          path="*"
          element={<Navigate to={ROUTES.login} replace />}
        />

        {/* Company Profile
<Route
  path={ROUTES.companyProfile}
  element={<CompanyProfilePage />}
/> */}

{/* Company Jobs */}
<Route
  path={ROUTES.companyJobs}
  element={<CompanyJobsPage />}
/>

<Route
  path={ROUTES.companyCreateJob}
  element={<CreateJobPage />}
/>

<Route path={ROUTES.adminJobs} element={<AdminJobsPage />} />
<Route
  path={ROUTES.adminJobDetails}
  element={<AdminJobDetailsPage />}
/>
<Route
  path={ROUTES.adminProjects}
  element={<AdminProjectsPage />}
/>
<Route
  path={ROUTES.adminPlans}
  element={<AdminPlansPage />}
/>
      </Routes>
    </BrowserRouter>
  )
}

export default App
