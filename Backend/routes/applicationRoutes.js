
import express from "express";

import {
  applyForJob,
  getMyApplications,
  getReceivedApplications,
  updateApplicationStatus,
} from "../controllers/applicationController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All application routes require authentication
router.use(protect);

// Candidate routes
router.post(
  "/",
  authorizeRoles("candidate"),
  applyForJob
);

router.get(
  "/my-applications",
  authorizeRoles("candidate"),
  getMyApplications
);

// Company routes
router.get(
  "/received",
  authorizeRoles("company"),
  getReceivedApplications
);

router.patch(
  "/:id/status",
  authorizeRoles("company"),
  updateApplicationStatus
);

export default router;