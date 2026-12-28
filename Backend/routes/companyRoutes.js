
import express from "express";

import {
  submitProfile,
  getMyProfile,
} from "../controllers/companyController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

import {
  uploadCompanyDocuments,
} from "../middleware/companyUpload.js";

import {
  validateCompanyDocuments,
} from "../middleware/validateCompanyDocuments.js";

import {
  getMyPayments,
  createMyPayment,
  deleteMyPayment,
} from "../controllers/paymentController.js";

import {
  sendShortlistRequest,
  getMyShortlistRequests,
} from "../controllers/companyShortlistRequestController.js";

import {
  uploadPaymentScreenshot,
} from "../middleware/paymentScreenshotUpload.js";

import {
  validatePaymentScreenshot,
} from "../middleware/validatePaymentScreenshot.js";

import {
  requestAdminInterview,
  getMyInterviewRequests,
} from "../controllers/companyInterviewRequestController.js";

const router = express.Router();

// All company routes require authentication and company role
router.use(protect);
router.use(authorizeRoles("company"));

// Get logged-in company's profile
router.get("/me", getMyProfile);

// Submit company profile with legal documents
router.post(
  "/profile",
  uploadCompanyDocuments,
  validateCompanyDocuments,
  submitProfile
);

// Company Payment Proofs
router.get("/payments", getMyPayments);
router.post(
  "/payments",
  uploadPaymentScreenshot,
  validatePaymentScreenshot,
  createMyPayment
);
router.delete("/payments/:id", deleteMyPayment);

// Company sends candidate shortlist request to HHS Admin
router.post(
  "/shortlist-requests",
  sendShortlistRequest
);

// Company requests HHS Admin to conduct a candidate interview
router.post(
  "/interview-requests",
  requestAdminInterview
);

router.get(
  "/interview-requests",
  getMyInterviewRequests
);
router.get(
  "/shortlist-requests",
  getMyShortlistRequests
);


export default router;
