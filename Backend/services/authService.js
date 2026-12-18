import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Plan from "../models/Plan.js";
import Subscription from "../models/Subscription.js";

const ROLE_TO_PLAN_TYPE = {
  candidate: "Candidate",
  company: "Companies",
};

const findFreePlanForRole = async (role) => {
  const planType = ROLE_TO_PLAN_TYPE[role];
  if (!planType) return null;

  const exactFreePlan = await Plan.findOne({
    type: planType,
    title: { $regex: /^free$/i },
     isActive: true,
  })
    .sort({ createdAt: -1 })
    .lean();

  if (exactFreePlan) return exactFreePlan;

  return Plan.findOne({
    type: planType,
    title: { $regex: /\bfree\b/i },
     isActive: true,
  })
    .sort({ createdAt: -1 })
    .lean();
};

const formatPlanSummary = (plan) => {
  if (!plan) return null;

  return {
    id: plan._id.toString(),
    type: plan.type,
    title: plan.title,
    detail: plan.detail,
  };
};

export const changeUserPassword = async (
  userId,
  currentPassword,
  newPassword
) => {
  const user = await User.findById(userId).select("+password");

  if (!user) {
    throw new Error("User account not found.");
  }

  if (user.accountStatus !== "active") {
    throw new Error("Your account is not active.");
  }

  const isPasswordValid = await bcrypt.compare(
    currentPassword,
    user.password
  );

  if (!isPasswordValid) {
    throw new Error("Current password is incorrect.");
  }

  if (currentPassword === newPassword) {
    throw new Error(
      "New password must be different from your current password."
    );
  }

  user.password = await bcrypt.hash(newPassword, 12);

  // Reset failed login tracking after successful password change
  user.failedLoginAttempts = 0;
  user.lockedUntil = null;

  await user.save();

  return true;
};

export const loginUser = async (email, password) => {
  const normalizedEmail = email.trim().toLowerCase();

  // Password aur security fields explicitly select karna
  const user = await User.findOne({
    email: normalizedEmail,
  })
    .select("+password +failedLoginAttempts +lockedUntil")
    .populate("subscriptionPlan", "type title detail");

  if (!user) {
    throw new Error("Invalid email or password.");
  }

  // Check whether the account is temporarily locked
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new Error("Too many failed attempts. Please try again later.");
  }

  // Expired lock ko clear karna
  if (user.lockedUntil && user.lockedUntil <= new Date()) {
    user.lockedUntil = null;
    user.failedLoginAttempts = 0;
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordValid) {
    user.failedLoginAttempts += 1;

    if (user.failedLoginAttempts >= 5) {
      user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
    }

    await user.save();

    throw new Error("Invalid email or password.");
  }

  if (user.accountStatus !== "active") {
    throw new Error("Your account is not active.");
  }

  if (!process.env.JWT_SECRET) {
    throw new Error("Authentication configuration error.");
  }

  // Successful login: reset failed attempts
  user.failedLoginAttempts = 0;
  user.lockedUntil = null;
  user.lastLoginAt = new Date();

  await user.save();


const expiresIn = process.env.JWT_EXPIRES_IN || "1d";


const token = jwt.sign(
  { id: user._id.toString() },
  process.env.JWT_SECRET,
  { expiresIn }
);

const decodedToken = jwt.decode(token);


  return {
    token,
    user: {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
      subscriptionPlan: formatPlanSummary(user.subscriptionPlan),
      subscriptionAssignedAt: user.subscriptionAssignedAt || null,
    },
  };
};

//Signup

export const registerUser = async (email, password, role) => {
  const normalizedEmail = email.trim().toLowerCase();

  // Duplicate email check
  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    const error = new Error("An account with this email already exists.");
    error.statusCode = 409;
    throw error;
  }

  const [hashedPassword, freePlan] = await Promise.all([
    bcrypt.hash(password, 12),
    findFreePlanForRole(role),
  ]);

  const subscriptionAssignedAt = freePlan ? new Date() : null;

  // Create user first
  const user = await User.create({
    email: normalizedEmail,
    password: hashedPassword,
    role,
    subscriptionPlan: freePlan?._id || null,
    subscriptionAssignedAt,
  });

  try {
    // Candidate Free Subscription
   // Candidate and Company Free Subscription
if (freePlan) {
      await Subscription.create({
        user: user._id,
        plan: freePlan._id,
        payment: null,

        planSnapshot: {
          title: freePlan.title,
          type: freePlan.type,
          price: freePlan.price ?? 0,
          currency: freePlan.currency || "USD",
          billingInterval: freePlan.billingInterval || "lifetime",
          features: freePlan.features || {},
        },

        status: "Active",

        startsAt: subscriptionAssignedAt,
        expiresAt: null,

        usage: {
          mockInterviewsUsed: 0,
          projectsAssigned: 0,
          internshipStartedAt: null,
          internshipEndsAt: null,
          weeklyCompetitionCount: 0,
          competitionWeekStart: null,
          dailyJobApplicationCount: 0,
          applicationDay: null,

          companyInterviewsUsed: 0,
  jobDisplaysUsed: 0,
  candidateShortlistsUsed: 0,
        },
      });
    }
  } catch (error) {
    // Prevent an account without its required subscription
    await User.findByIdAndDelete(user._id);
    throw error;
  }

  return {
    id: user._id.toString(),
    email: user.email,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    subscriptionPlan: formatPlanSummary(freePlan),
    subscriptionAssignedAt,
  };
};


// Initialize the default admin account
export const initializeAdmin = async () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL or ADMIN_PASSWORD is missing from .env");
  }

  if (password.length < 8 || password.length > 128) {
    throw new Error("Admin password must be between 8 and 128 characters.");
  }

 const existingUser = await User.findOne({ email }).select("+password");

if (existingUser) {
  if (existingUser.role !== "admin") {
    throw new Error(
      "ADMIN_EMAIL is already registered to a non-admin account."
    );
  }

  const passwordMatches = await bcrypt.compare(
    password,
    existingUser.password
  );

  if (!passwordMatches) {
    existingUser.password = await bcrypt.hash(password, 12);
    existingUser.failedLoginAttempts = 0;
    existingUser.lockedUntil = null;

    await existingUser.save();

    console.log("Admin password synchronized with .env.");
  }

  return;
}

  const hashedPassword = await bcrypt.hash(password, 12);

  await User.create({
    email,
    password: hashedPassword,
    role: "admin",
    accountStatus: "active",
    isEmailVerified: true,
    emailVerifiedAt: new Date(),
  });

  console.log("Admin account initialized successfully.");
};