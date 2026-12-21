
import { lazy, Suspense, useEffect } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom'

const HomePage = lazy(() => import('./pages/Home-Page/HHS'))
const AboutPage = lazy(() => import('./pages/About-Us-Page/AboutUs'))
const CandidatesInfoPage = lazy(() => import('./pages/Candidates/Candidates'))
const CompaniesInfoPage = lazy(() => import('./features/Companies/Companies'))
const Ask = lazy(() => import('./pages/Ask/Ask'))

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
import AdminPaymentsPage from "./features/admin/pages/AdminPaymentsPage";
import AdminMessagesPage from "./features/admin/pages/AdminMessagesPage";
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
import CompanyMessagesPage from "./features/Companies/Messages/CompanyMessagesPage";
import CompanyPaymentPage from "./features/Companies/Payment/CompanyPaymentPage";
import CompanyLayout from "./features/Companies/Dashboard/layout/CompanyLayout";
import CompanyDashboardPage from "./features/Companies/Dashboard/pages/CompanyDashboardPage";
import CandidateRecommendationsPage from "./features/candidate/pages/CandidateRecommendationsPage";
import CandidatePaymentPage from "./features/candidate/pages/CandidatePaymentPage";
import CandidateLayout from "./features/candidate/layout/CandidateLayout";
import CandidateMockInterviewsPage from "./features/candidate/pages/CandidateMockInterviewsPage";
import AdminMockInterviewsPage from "./features/admin/pages/AdminMockInterviewsPage";
import AdminShortlistRequestsPage from "./features/admin/pages/AdminShortlistRequestsPage";
import AdminInterviewRequestsPage from "./features/admin/pages/AdminInterviewRequestsPage";
import CandidateInternshipPage from "./features/candidate/pages/CandidateInternshipPage";
import AdminInternshipRequestsPage from "./features/admin/pages/AdminInternshipRequestsPage";


function ScrollToHash() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const scrollToTarget = () => {
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView({ behavior: "smooth" });
          return true;
        }
        return false;
      };

      if (!scrollToTarget()) {
        const timer = setTimeout(scrollToTarget, 100);
        return () => clearTimeout(timer);
      }
      return undefined;
    }

    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToHash />
      <Suspense fallback={null}>
      <Routes>

        {/* Public Pages */}
        <Route
          path={ROUTES.home}
          element={<HomePage />}
        />

        <Route
          path={ROUTES.aboutUs}
          element={<AboutPage />}
        />

        <Route
          path={ROUTES.candidates}
          element={<CandidatesInfoPage />}
        />

        <Route
          path={ROUTES.companies}
          element={<CompaniesInfoPage />}
        />

        <Route
          path={ROUTES.ask}
          element={<Ask />}
        />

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
  path={ROUTES.candidateMockInterviews}
  element={
    <ProtectedRoute allowedRole="candidate">
      <CandidateLayout>
        <CandidateMockInterviewsPage />
      </CandidateLayout>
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

        <Route
          path={ROUTES.candidatePayment}
          element={
            <ProtectedRoute allowedRole="candidate">
              <CandidatePaymentPage />
            </ProtectedRoute>
          }
        />

        {/* Candidate Jobs */}
<Route
  path={ROUTES.candidateJobs}
  element={
    <ProtectedRoute allowedRole="candidate">
      <CandidateLayout>
        <CandidateJobsPage />
      </CandidateLayout>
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
      <CandidateLayout>
        <CandidateRecommendationsPage />
      </CandidateLayout>
    </ProtectedRoute>
  }
/>

{/* Candidate My Applications */}
<Route
  path={ROUTES.candidateApplications}
  element={
    <ProtectedRoute allowedRole="candidate">
      <CandidateLayout>
        <MyApplicationsPage />
      </CandidateLayout>
    </ProtectedRoute>
  }
/>

{/* Candidate My Internship */}
<Route
  path={ROUTES.candidateInternship}
  element={
    <ProtectedRoute allowedRole="candidate">
      <CandidateLayout>
        <CandidateInternshipPage />
      </CandidateLayout>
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

  {/* Company Messages */}
  <Route
    path={ROUTES.companyMessages}
    element={<CompanyMessagesPage />}
  />

  {/* Company Payment */}
  <Route
    path={ROUTES.companyPayment}
    element={<CompanyPaymentPage />}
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

        {/* Admin Shortlist Requests */}
<Route
  path={ROUTES.adminShortlistRequests}
  element={
    <ProtectedRoute allowedRole="admin">
      <AdminShortlistRequestsPage />
    </ProtectedRoute>
  }
/>

{/* Admin Interview Requests */}
<Route
  path={ROUTES.adminInterviewRequests}
  element={
    <ProtectedRoute allowedRole="admin">
      <AdminInterviewRequestsPage />
    </ProtectedRoute>
  }
/>

{/* Admin Internship Requests */}
<Route
  path="/admin/internship-requests"
  element={
    <ProtectedRoute allowedRole="admin">
      <AdminInternshipRequestsPage />
    </ProtectedRoute>
  }
/>

        {/* Admin Mock Interviews */}
<Route
  path="/admin/mock-interviews"
  element={
    <ProtectedRoute allowedRole="admin">
      <AdminMockInterviewsPage />
    </ProtectedRoute>
  }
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

{/* Admin Payments */}
<Route
  path={ROUTES.adminPayments}
  element={
    <ProtectedRoute allowedRole="admin">
      <AdminPaymentsPage />
    </ProtectedRoute>
  }
/>

{/* Admin Messages */}
<Route
  path={ROUTES.adminMessages}
  element={
    <ProtectedRoute allowedRole="admin">
      <AdminMessagesPage />
    </ProtectedRoute>
  }
/>

        {/* Unknown Routes */}
        <Route
          path="*"
          element={<Navigate to={ROUTES.home} replace />}
        />

      </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
