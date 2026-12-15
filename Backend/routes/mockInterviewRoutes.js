import express from "express";

import {
  createMockInterviewRequest,
  getMyMockInterviews,
  respondToMockInterview,
} from "../controllers/mockInterviewController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("candidate"));

// Submit a mock interview request
router.post("/requests", createMockInterviewRequest);

// Candidate's mock interview history
router.get("/my", getMyMockInterviews);

// Accept, decline or request rescheduling
router.patch("/:id/respond", respondToMockInterview);

export default router;