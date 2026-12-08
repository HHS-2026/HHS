
import express from "express";

import {
  getMyCandidateProfile,
  saveCandidateProfile,
  publishMyCandidateProfile,
  uploadMyCandidatePhoto,
  updateMyPrivacySettings,
    getMyNotificationSettings,
  updateMyNotificationSettings,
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

router.patch("/publish", publishMyCandidateProfile);

// Notification settings
router.get("/notification-settings", getMyNotificationSettings);

router.patch("/notification-settings", updateMyNotificationSettings);

export default router;
