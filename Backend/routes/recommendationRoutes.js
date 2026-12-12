
import express from "express";

import {
  createRecommendation,
  getMyRecommendations,
  getSentRecommendations,
  respondRecommendation,
  changeRecommendationVisibility,
  removeRecommendation,
  getPublicRecommendations,
} from "../controllers/recommendationController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public route: approved recommendations only
// Is route ko protect middleware se pehle rakhein.
router.get(
  "/public/:candidateId",
  getPublicRecommendations
);

// All routes below require authentication
router.use(protect);

// Company routes
router.post(
  "/",
  authorizeRoles("company"),
  createRecommendation
);

router.get(
  "/sent",
  authorizeRoles("company"),
  getSentRecommendations
);

// Candidate routes
router.get(
  "/my",
  authorizeRoles("candidate"),
  getMyRecommendations
);

router.patch(
  "/:id/respond",
  authorizeRoles("candidate"),
  respondRecommendation
);

router.patch(
  "/:id/visibility",
  authorizeRoles("candidate"),
  changeRecommendationVisibility
);

router.patch(
  "/:id/remove",
  authorizeRoles("candidate"),
  removeRecommendation
);

export default router;
