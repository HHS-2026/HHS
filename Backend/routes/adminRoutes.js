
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
   getAllJobs,
  getJobById,
} from "../controllers/adminController.js";

import {
  viewCompanyDocument,
  viewRecruiterDocument,
} from "../controllers/adminDocumentController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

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

// Job Management
router.get("/jobs", getAllJobs);
router.get("/jobs/:id", getJobById);

export default router;
