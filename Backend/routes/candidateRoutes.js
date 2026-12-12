
import express from "express";

import {
  getMyCandidateProfile,
  saveCandidateProfile,
  publishMyCandidateProfile,
  uploadMyCandidatePhoto,
  updateMyPrivacySettings,
    getMyNotificationSettings,
  updateMyNotificationSettings,
  getMyAssignedProjects,
  submitMyAssignedProject,
  updateAssignedProjectFeedbackVisibility,
  getMyDashboardOverview,
} from "../controllers/candidateController.js";

import {
  uploadProjectSubmission,
} from "../middleware/projectSubmissionUpload.js";

import {
  validateProjectSubmission,
} from "../middleware/validateProjectSubmission.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

import {
  uploadCandidatePhoto,
} from "../middleware/candidatePhotoUpload.js";

import {
  validateCandidatePhoto,
} from "../middleware/validateCandidatePhoto.js";


const router = express.Router();

router.use(protect);
router.use(authorizeRoles("candidate"));

router.get("/me", getMyCandidateProfile);
router.get("/dashboard", getMyDashboardOverview);
router.get("/assigned-projects", getMyAssignedProjects);
router.post(
  "/assigned-projects/:projectId/submit",
  uploadProjectSubmission,
  validateProjectSubmission,
  submitMyAssignedProject
);
router.patch(
  "/assigned-projects/:projectId/feedback-visibility",
  updateAssignedProjectFeedbackVisibility
);
router.patch("/privacy-settings", updateMyPrivacySettings);

router.put("/profile", saveCandidateProfile);

router.post(
  "/photo",
  uploadCandidatePhoto,
  validateCandidatePhoto,
  uploadMyCandidatePhoto
);

router.patch("/publish", publishMyCandidateProfile);

// Notification settings
router.get("/notification-settings", getMyNotificationSettings);

router.patch("/notification-settings", updateMyNotificationSettings);

export default router;
