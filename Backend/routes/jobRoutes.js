
import express from "express";

import {
  createJob,
  getMyJobs,
  updateJob,
  publishJob,
  closeJob,
  getCandidateJobs,
} from "../controllers/jobController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public route for home page latest published jobs
router.get("/public", getCandidateJobs);

// All job routes require company authentication
router.use(protect);
router.use(authorizeRoles("company"));

// Get logged-in company's jobs
router.get("/my-jobs", getMyJobs);

// Create a new job
router.post("/", createJob);

// Update an existing job
router.put("/:id", updateJob);

// Publish a draft job
router.patch("/:id/publish", publishJob);

// Close a published job
router.patch("/:id/close", closeJob);

export default router;
