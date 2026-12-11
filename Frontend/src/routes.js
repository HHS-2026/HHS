export const ROUTES = Object.freeze({
  home: '/',
  aboutUs: '/about-us',
  candidates: '/candidates',
  companies: '/companies',
  ask: '/ask',
  login: '/login',
  signup: '/signup',

  candidateProfile: '/candidate/profile',
  companyProfile: '/company/profile',
  recruiterProfile: '/recruiter/profile',

  candidateDashboard: "/candidate/dashboard",

  // Admin Routes
  adminDashboard: '/admin/dashboard',
  adminCompanies: '/admin/companies',
  adminCompanyDetails: '/admin/companies/:id',
  adminRecruiters: '/admin/recruiters',
adminRecruiterDetails: '/admin/recruiters/:id',
adminCandidates: '/admin/candidates',
adminCandidateDetails: '/admin/candidates/:id',

// Company Job Routes
  companyJobs: '/company/jobs',
  companyCreateJob: '/company/jobs/create',

  adminJobs: "/admin/jobs",

adminJobDetails: "/admin/jobs/:id",
adminApplications: "/admin/applications",
  adminJobDetails: "/admin/jobs/:id",
  adminProjects: "/admin/projects",
  adminProjectFeedback: "/admin/project-feedback",
  adminPlans: "/admin/plans",

});