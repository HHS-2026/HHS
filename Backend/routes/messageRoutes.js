
import express from "express";

import {
  getAdminConversations,
  getAdminMessageUsers,
  getAdminMessageCompanies,
  adminSendMessage,
  adminSendCompanyMessage,
  getAdminMessages,
  adminReplyMessage,
  getCompanyMessageContacts,
  companySendMessage,
  companyReplyMessage,
  getCompanyMessages,
  getCandidateConversations,
  getCandidateMessages,
  candidateReplyMessage,
  sendAssistanceMessage,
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

// Get all candidates for admin messaging
router.get(
  "/admin/users",
  authorizeRoles("admin"),
  getAdminMessageUsers
);

// Get all companies for admin messaging
router.get(
  "/admin/companies",
  authorizeRoles("admin"),
  getAdminMessageCompanies
);

// Start conversation / send message to company
router.post(
  "/admin/conversations/company/:companyId",
  authorizeRoles("admin"),
  adminSendCompanyMessage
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
// COMPANY ROUTES
// ==========================================

// Candidates who applied to this company's jobs
router.get(
  "/company/contacts",
  authorizeRoles("company"),
  getCompanyMessageContacts
);

// Send message to an applicant
router.post(
  "/company/conversations/candidate/:candidateId",
  authorizeRoles("company"),
  companySendMessage
);

// Get messages of a company conversation
router.get(
  "/company/conversations/:conversationId/messages",
  authorizeRoles("company"),
  getCompanyMessages
);

// Company reply in a conversation (Admin or Candidate)
router.post(
  "/company/conversations/:conversationId/reply",
  authorizeRoles("company"),
  companyReplyMessage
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

// ==========================================
// NEED ASSISTANCE (CANDIDATE / COMPANY -> ADMIN)
// ==========================================

router.post(
  "/assistance",
  authorizeRoles("candidate", "company"),
  sendAssistanceMessage
);

export default router;
