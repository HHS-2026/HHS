
import express from "express";

import {
  getCandidateJobs,
  getCandidateJobDetails,
} from "../controllers/jobController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Candidate authentication
router.use(protect);
router.use(authorizeRoles("candidate"));

// Browse published jobs
router.get("/", getCandidateJobs);

// View job details
router.get("/:id", getCandidateJobDetails);

export default router;
