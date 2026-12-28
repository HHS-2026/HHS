
import express from "express";

import {
  getDashboardStats,
  getAllCompanies,
  getPendingCompanies,
  getCompanyById,
  reviewCompany,
  startCompanyReview,
  getAllRecruiters,
  getRecruiterById,
  startRecruiterReview,
  reviewRecruiter,
  getAllCandidates,
  getCandidateById,
  assignProjectToCandidate,
  getSubmittedProjectsForFeedback,
  addProjectSubmissionFeedback,
   getAllJobs,
  getJobById,
 getAdminApplications, 
 getAdminShortlistRequests,
approveAdminShortlistRequest,
rejectAdminShortlistRequest,
getAdminInterviewRequests,
  approveAdminInterviewRequest,
  rejectAdminInterviewRequest,
  shortlistAdminRequest,
} from "../controllers/adminController.js";

import {
  viewCompanyDocument,
  viewRecruiterDocument,
} from "../controllers/adminDocumentController.js";

import {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} from "../controllers/adminProjectController.js";

import {
  getAllPlans,
  getPlanById,
  createPlan,
  updatePlan,
  deletePlan,
} from "../controllers/adminPlanController.js";

import {
  getAllAdminPayments,
  updateAdminPaymentStatus,
  activateApprovedPaymentSubscription,
} from "../controllers/adminPaymentController.js";

import { analyzeCandidateProfile } from "../controllers/adminAiController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import {
  getMockInterviewRequests,
  reviewMockInterviewRequest,
  getAllMockInterviews,
  updateMockInterview,
  submitMockInterviewFeedback,
} from "../controllers/mockInterviewController.js";

import {
  getInternshipRequestsForAdmin,
  approveInternship,
  rejectInternship,
} from "../controllers/internshipController.js";

const router = express.Router();

// All routes require admin authentication
router.use(protect, authorizeRoles("admin"));

// Admin dashboard
router.get("/dashboard", getDashboardStats);

// Company verification requests
router.get("/companies/pending", getPendingCompanies);
router.get("/companies", getAllCompanies);
router.get("/companies/:id", getCompanyById);

// View company verification documents
router.get(
  "/companies/:id/documents/:type",
  viewCompanyDocument
);

// Start reviewing a company
router.patch(
  "/companies/:id/start-review",
  startCompanyReview
);

// Approve or reject company
router.patch("/companies/:id/review", reviewCompany);

// Recruiter verification
router.get("/recruiters", getAllRecruiters);
router.get("/recruiters/:id", getRecruiterById);

// View recruiter verification documents
router.get(
  "/recruiters/:id/documents/:type",
  viewRecruiterDocument
);

// Start reviewing a recruiter
router.patch(
  "/recruiters/:id/start-review",
  startRecruiterReview
);

// Approve or reject recruiter
router.patch(
  "/recruiters/:id/review",
  reviewRecruiter
);

// Candidate management
router.get("/candidates", getAllCandidates);
router.get("/candidates/:id", getCandidateById);
router.patch("/candidates/:id/assign-project", assignProjectToCandidate);
router.post("/candidates/:id/ai-analysis", analyzeCandidateProfile);

// Job Management
router.get("/jobs", getAllJobs);
router.get("/jobs/:id", getJobById);

// Project Management
router.get("/projects", getAllProjects);
router.get("/projects/:id", getProjectById);
router.post("/projects", createProject);
router.put("/projects/:id", updateProject);
router.delete("/projects/:id", deleteProject);

// Project Feedback Management
router.get("/project-feedbacks", getSubmittedProjectsForFeedback);
router.post(
  "/project-feedbacks/:candidateId/:projectId",
  addProjectSubmissionFeedback
);

// Plan Management
router.get("/plans", getAllPlans);
router.get("/plans/:id", getPlanById);
router.post("/plans", createPlan);
router.put("/plans/:id", updatePlan);
router.delete("/plans/:id", deletePlan);

// Mock Interview Management
router.get(
  "/mock-interviews/requests",
  getMockInterviewRequests
);

router.patch(
  "/mock-interviews/:id/review",
  reviewMockInterviewRequest
);

router.get(
  "/mock-interviews",
  getAllMockInterviews
);

router.patch(
  "/mock-interviews/:id",
  updateMockInterview
);

router.patch(
  "/mock-interviews/:id/feedback",
  submitMockInterviewFeedback
);

// Payment Proof Management
router.get("/payments", getAllAdminPayments);
router.patch("/payments/:id/status", updateAdminPaymentStatus);
router.post(
  "/payments/:id/activate-subscription",
  activateApprovedPaymentSubscription
);

// Application Management
router.get("/applications", getAdminApplications);

// Company shortlist requests
router.get("/shortlist-requests", getAdminShortlistRequests);

router.patch(
  "/shortlist-requests/:requestId/approve",
  approveAdminShortlistRequest
);

router.patch(
  "/shortlist-requests/:requestId/reject",
  rejectAdminShortlistRequest
);

router.patch(
  "/shortlist-requests/:requestId/shortlist",
  shortlistAdminRequest
);

// Company interview requests for Admin
router.get(
  "/interview-requests",
  getAdminInterviewRequests
);

router.patch(
  "/interview-requests/:requestId/approve",
  approveAdminInterviewRequest
);

router.patch(
  "/interview-requests/:requestId/reject",
  rejectAdminInterviewRequest
);

// Internship Request Management
router.get(
  "/internship-requests",
  getInternshipRequestsForAdmin
);

router.patch(
  "/internship-requests/:requestId/approve",
  approveInternship
);

router.patch(
  "/internship-requests/:requestId/reject",
  rejectInternship
);

export default router;
