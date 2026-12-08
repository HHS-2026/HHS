
import express from "express";

import {
  getMyProjects,
  createMyProject,
  updateMyProject,
  deleteMyProject,
} from "../controllers/candidateProjectController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All routes require candidate authentication
router.use(protect);
router.use(authorizeRoles("candidate"));

// Get all personal projects
router.get("/", getMyProjects);

// Add a project
router.post("/", createMyProject);

// Update a project
router.put("/:id", updateMyProject);

// Delete a project
router.delete("/:id", deleteMyProject);

export default router;