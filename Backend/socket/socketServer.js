import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

let io = null;

export const getUserRoom = (userId) => `user:${String(userId)}`;

export const initSocketServer = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:5173",
      methods: ["GET", "POST", "PATCH"],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const rawToken =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization ||
        "";
      const token = String(rawToken).replace(/^Bearer\s+/i, "").trim();

      if (!token || !process.env.JWT_SECRET) {
        return next(new Error("Authentication required."));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded?.id) {
        return next(new Error("Invalid authentication token."));
      }

      const user = await User.findById(decoded.id)
        .select("role accountStatus")
        .lean();

      if (!user || user.accountStatus !== "active") {
        return next(new Error("Account not active."));
      }

      socket.user = {
        id: user._id.toString(),
        role: user.role,
      };

      return next();
    } catch {
      return next(new Error("Invalid or expired authentication token."));
    }
  });

  io.on("connection", (socket) => {
    if (socket.user?.id) {
      socket.join(getUserRoom(socket.user.id));
    }
  });

  return io;
};

export const emitToUser = (userId, eventName, payload) => {
  if (!io || !userId) return;
  io.to(getUserRoom(userId)).emit(eventName, payload);
};
