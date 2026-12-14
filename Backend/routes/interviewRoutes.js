
import express from "express";

import {
  createInterview,
  getMyCompanyInterviews,
  getMyCandidateInterviews,
  respondToInterviewInvitation,
  updateInterview,
} from "../controllers/interviewController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// Company routes
router.post(
  "/company/:applicationId",
  authorizeRoles("company"),
  createInterview
);

router.get(
  "/company",
  authorizeRoles("company"),
  getMyCompanyInterviews
);

router.patch(
  "/company/:id",
  authorizeRoles("company"),
  updateInterview
);

// Candidate routes
router.get(
  "/candidate",
  authorizeRoles("candidate"),
  getMyCandidateInterviews
);

router.patch(
  "/candidate/:id/respond",
  authorizeRoles("candidate"),
  respondToInterviewInvitation
);

export default router;
