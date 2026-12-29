
import express from "express";
// Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
// import http from "http";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "path";

import connectDB from "./config/db.js";
import candidateRoutes from "./routes/candidateRoutes.js";
import authRoutes from './routes/authRoutes.js'
import companyRoutes from "./routes/companyRoutes.js";
import recruiterRoutes from "./routes/recruiterRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import { initializeAdmin } from "./services/authService.js";
import jobRoutes from "./routes/jobRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import interviewRoutes from "./routes/interviewRoutes.js";
import candidateProjectRoutes from "./routes/candidateProjectRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import supportRoutes from "./routes/supportRoutes.js";
import candidateJobRoutes from "./routes/candidateJobRoutes.js";
import recommendationRoutes from "./routes/recommendationRoutes.js";
import { getPlans } from "./controllers/adminPlanController.js";
import mockInterviewRoutes from "./routes/mockInterviewRoutes.js";
// Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
// import { initSocketServer } from "./socket/socketServer.js";

dotenv.config();

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());

// Frontend connection
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  })
);

// Parse JSON request bodies
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// API rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.use("/api", apiLimiter);

// Serverless-safe database + admin initialization (cached per warm instance)
const initState = (globalThis.__hhsInitState ??= {
  adminInitialized: false,
  adminPromise: null,
});

const ensureReady = async () => {
  await connectDB();

  if (!initState.adminInitialized) {
    if (!initState.adminPromise) {
      initState.adminPromise = initializeAdmin()
        .then(() => {
          initState.adminInitialized = true;
        })
        .catch((err) => {
          initState.adminPromise = null;
          console.error("Admin initialization warning:", err.message);
        });
    }
    await initState.adminPromise;
  }
};

// Health-check route (no DB wait needed)
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "HHS backend is running",
  });
});

app.use("/api", async (req, res, next) => {
  try {
    await ensureReady();
    next();
  } catch (error) {
    next(error);
  }
});

app.use("/api/candidates", candidateRoutes);
app.use('/api/auth', authRoutes)
app.use("/api/companies", companyRoutes);
app.use("/api/recruiters", recruiterRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/interviews", interviewRoutes);
app.use("/api/mock-interviews", mockInterviewRoutes);
app.use("/api/candidate-projects", candidateProjectRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/candidate/jobs", candidateJobRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.get("/api/plans", getPlans);



app.use(
  "/candidate-photos",
  helmet.crossOriginResourcePolicy({
    policy: "cross-origin",
  }),
  express.static(
    path.resolve("uploads/candidates/profile-photos")
  )
);

app.use(
  "/project-submissions",
  helmet.crossOriginResourcePolicy({
    policy: "cross-origin",
  }),
  express.static(
    path.resolve("uploads/candidates/project-submissions")
  )
);

app.use(
  "/payment-screenshots",
  helmet.crossOriginResourcePolicy({
    policy: "cross-origin",
  }),
  express.static(
    path.resolve("uploads/candidates/payment-screenshots")
  )
);



// Global Error Handler
app.use((err, req, res, next) => {
  console.error("API Error:", err);

  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Internal server error."
        : err.message,
  });
});



// Connect database, then start server (only for local/long-running Node environments)
const startServer = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from .env");
    }

    await connectDB();
    // Initialize Admin Account
    await initializeAdmin();

    // Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
    // const httpServer = http.createServer(app);
    // initSocketServer(httpServer);
    // httpServer.listen(PORT, () => {
    //   console.log(`HHS backend running on port ${PORT}`);
    // });

    app.listen(PORT, () => {
      console.log(`HHS backend running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Backend startup failed:", error.message);
    process.exit(1);
  }
};

if (!process.env.VERCEL) {
  startServer();
}

export default app;
