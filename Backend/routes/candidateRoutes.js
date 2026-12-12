
import express from "express";

import {
  getMyCandidateProfile,
  saveCandidateProfile,
  publishMyCandidateProfile,
  uploadMyCandidatePhoto,
  uploadMyCandidateResume, 
  updateMyPrivacySettings,
    getMyNotificationSettings,
  updateMyNotificationSettings,
  downloadMyData,
  deleteMyAccount,
} from "../controllers/candidateController.js";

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

import {
  uploadCandidateResume,
} from "../middleware/resumeUpload.js";

import {
  validateCandidateResume,
} from "../middleware/validateCandidateResume.js";


const router = express.Router();

router.use(protect);
router.use(authorizeRoles("candidate"));

router.get("/me", getMyCandidateProfile);
router.patch("/privacy-settings", updateMyPrivacySettings);

router.put("/profile", saveCandidateProfile);

router.post(
  "/photo",
  uploadCandidatePhoto,
  validateCandidatePhoto,
  uploadMyCandidatePhoto
);

// Candidate Resume Upload
router.post(
  "/resume",
  uploadCandidateResume,
  validateCandidateResume,
  uploadMyCandidateResume
);

router.patch("/publish", publishMyCandidateProfile);

// Notification settings
router.get("/notification-settings", getMyNotificationSettings);

router.patch("/notification-settings", updateMyNotificationSettings);
// Account Management - Export My Data
router.get("/export-data", downloadMyData);

router.delete("/delete-account", deleteMyAccount);

export default router;
