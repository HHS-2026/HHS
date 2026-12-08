
import express from "express";

import {
  getAdminConversations,
  adminSendMessage,
  getAdminMessages,
  adminReplyMessage,
  getCandidateConversations,
  getCandidateMessages,
  candidateReplyMessage,
} from "../controllers/messageController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All message routes require authentication
router.use(protect);

// ==========================================
// ADMIN ROUTES
// ==========================================

// Get all admin conversations
router.get(
  "/admin/conversations",
  authorizeRoles("admin"),
  getAdminConversations
);

// Start conversation / send first message
router.post(
  "/admin/conversations/candidate/:candidateId",
  authorizeRoles("admin"),
  adminSendMessage
);

// Get messages of a conversation
router.get(
  "/admin/conversations/:conversationId/messages",
  authorizeRoles("admin"),
  getAdminMessages
);

// Admin reply
router.post(
  "/admin/conversations/:conversationId/reply",
  authorizeRoles("admin"),
  adminReplyMessage
);

// ==========================================
// CANDIDATE ROUTES
// ==========================================

// Get candidate conversations
router.get(
  "/candidate/conversations",
  authorizeRoles("candidate"),
  getCandidateConversations
);

// Get candidate conversation messages
router.get(
  "/candidate/conversations/:conversationId/messages",
  authorizeRoles("candidate"),
  getCandidateMessages
);

// Candidate reply
router.post(
  "/candidate/conversations/:conversationId/reply",
  authorizeRoles("candidate"),
  candidateReplyMessage
);

export default router;
