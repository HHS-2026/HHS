import { Router } from "express";

import {
  login,
  register,
  changePassword,
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);

// Protected password change route
router.patch("/change-password", protect, changePassword);

export default router;