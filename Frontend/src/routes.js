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
candidateJobs: "/candidate/dashboard/jobs",
candidateSupport: "/candidate/dashboard/support",
  candidateApplications: '/candidate/dashboard/my-applications',
  candidateInternship: "/candidate/dashboard/internship",

  candidateResume: "/candidate/dashboard/resume",
candidateProjects: "/candidate/dashboard/projects",
candidateCompanyProjects: "/candidate/dashboard/company-projects",
candidateMessages: "/candidate/dashboard/messages",
candidatePayment: "/candidate/dashboard/payment",
candidateAccount: "/candidate/dashboard/account",
candidateMockInterviews: "/candidate/dashboard/mock-interviews",

  // Admin Routes
  adminDashboard: '/admin/dashboard',
  adminCompanies: '/admin/companies',
  adminCompanyDetails: '/admin/companies/:id',
  adminRecruiters: '/admin/recruiters',
adminRecruiterDetails: '/admin/recruiters/:id',
adminCandidates: '/admin/candidates',
adminCandidateDetails: '/admin/candidates/:id',
adminInterviewRequests: "/admin/interview-requests",

// Company Job Routes

// Company Dashboard Routes
companyDashboard: "/company/dashboard",

  companyJobs: '/company/jobs',
  companyCreateJob: '/company/jobs/create',
  companyApplications: "/company/applications",
  companyMessages: "/company/messages",
  companyPayment: "/company/payment",


  adminJobs: "/admin/jobs",

adminJobDetails: "/admin/jobs/:id",
adminApplications: "/admin/applications",
adminShortlistRequests: "/admin/shortlist-requests",
  adminProjects: "/admin/projects",
  adminProjectFeedback: "/admin/project-feedback",
  adminPlans: "/admin/plans",
  adminPayments: "/admin/payments",
  adminMessages: "/admin/messages",

candidateRecommendations: "/candidate/dashboard/recommendations",
});