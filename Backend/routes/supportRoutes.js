
import express from "express";

import {
  createSupportTicket,
  getMySupportTickets,
} from "../controllers/supportController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Only authenticated candidates can access these routes.
router.use(protect);
router.use(authorizeRoles("candidate"));

// Submit a new support complaint
router.post("/tickets", createSupportTicket);

// Get logged-in candidate's support tickets
router.get("/my-tickets", getMySupportTickets);

export default router;
