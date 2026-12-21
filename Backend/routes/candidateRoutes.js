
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
  getMyAssignedProjects,
  submitMyAssignedProject,
  updateAssignedProjectFeedbackVisibility,
  getMyDashboardOverview,
  downloadMyData,
  deleteMyAccount,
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

import {
  uploadCandidateResume,
} from "../middleware/resumeUpload.js";

import {
  validateCandidateResume,
} from "../middleware/validateCandidateResume.js";

import {
  getMyPayments,
  createMyPayment,
  deleteMyPayment,
} from "../controllers/paymentController.js";

import {
  uploadPaymentScreenshot,
} from "../middleware/paymentScreenshotUpload.js";

import {
  validatePaymentScreenshot,
} from "../middleware/validatePaymentScreenshot.js";
import {
  requestInternship,
  getCandidateInternshipRequests,
  getCandidateInternships,
} from "../controllers/internshipController.js";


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

// Candidate Payment Screenshots
router.get("/payments", getMyPayments);
router.post(
  "/payments",
  uploadPaymentScreenshot,
  validatePaymentScreenshot,
  createMyPayment
);
router.delete("/payments/:id", deleteMyPayment);

// Candidate Internship
router.post("/internship-requests", requestInternship);
router.get("/internship-requests", getCandidateInternshipRequests);
router.get("/internships", getCandidateInternships);

export default router;
