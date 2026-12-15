import mongoose from "mongoose";

import MockInterview from "../models/MockInterview.js";
import Candidate from "../models/Candidate.js";
import User from "../models/User.js";
import Subscription from "../models/Subscription.js";
import Notification from "../models/Notification.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const isValidId = (id) => mongoose.isValidObjectId(id);

const createNotification = async ({
  recipient,
  recipientRole,
  type,
  title,
  message,
  mockInterviewId,
}) => {
  return Notification.create({
    recipient,
    recipientRole,
    type,
    title,
    message,
    relatedEntity: {
      entityType: "mockInterview",
      entityId: mockInterviewId,
    },
  });
};

const notifyAdmins = async ({
  type = "system",
  title,
  message,
  mockInterviewId,
}) => {
  const admins = await User.find({
    role: "admin",
    accountStatus: "active",
  })
    .select("_id")
    .lean();

  if (!admins.length) {
    return;
  }

  await Notification.insertMany(
    admins.map((admin) => ({
      recipient: admin._id,
      recipientRole: "admin",
      type,
      title,
      message,
      relatedEntity: {
        entityType: "mockInterview",
        entityId: mockInterviewId,
      },
    }))
  );
};

const notifyCandidate = async ({
  userId,
  type,
  title,
  message,
  mockInterviewId,
}) => {
  return createNotification({
    recipient: userId,
    recipientRole: "candidate",
    type,
    title,
    message,
    mockInterviewId,
  });
};

// Find an eligible active candidate subscription
const getEligibleSubscription = async (userId) => {
  const now = new Date();

  const subscription = await Subscription.findOne({
    user: userId,
    status: "Active",
    "planSnapshot.type": "Candidate",
    startsAt: { $lte: now },
    $or: [
      { expiresAt: null },
      { expiresAt: { $gt: now } },
    ],
  }).sort({ startsAt: -1 });

  if (!subscription) {
    throw createError(
      "No active candidate subscription found.",
      403
    );
  }

  const limit =
    subscription.planSnapshot.features.mockInterviewLimit;

  const used =
    subscription.usage.mockInterviewsUsed || 0;

  if (limit <= 0 || used >= limit) {
    throw createError(
      "Your mock interview allowance has been exhausted.",
      403
    );
  }

  return subscription;
};

// Reserve one mock interview allowance atomically
const reserveMockInterviewSlot = async (userId) => {
  const subscription = await getEligibleSubscription(userId);

  const limit =
    subscription.planSnapshot.features.mockInterviewLimit;

  const now = new Date();

  const reservedSubscription = await Subscription.findOneAndUpdate(
    {
      _id: subscription._id,
      user: userId,
      status: "Active",
      startsAt: { $lte: now },
      $or: [
        { expiresAt: null },
        { expiresAt: { $gt: now } },
      ],
      "usage.mockInterviewsUsed": { $lt: limit },
    },
    {
      $inc: {
        "usage.mockInterviewsUsed": 1,
      },
    },
    {
      returnDocument: "after",
    }
  );

  if (!reservedSubscription) {
    throw createError(
      "Mock interview allowance is no longer available.",
      403
    );
  }

  return reservedSubscription;
};

// Release allowance if the initial scheduling operation fails
const releaseMockInterviewSlot = async (subscriptionId) => {
  await Subscription.updateOne(
    {
      _id: subscriptionId,
      "usage.mockInterviewsUsed": { $gt: 0 },
    },
    {
      $inc: {
        "usage.mockInterviewsUsed": -1,
      },
    }
  );
};

// Candidate submits request
export const createMockInterviewRequest = async (
  userId,
  requestMessage = ""
) => {
  if (
    typeof requestMessage !== "string" ||
    requestMessage.length > 1000
  ) {
    throw createError("Invalid request message.");
  }

  const candidate = await Candidate.findOne({
    user: userId,
  });

  if (!candidate) {
    throw createError("Candidate profile not found.", 404);
  }

  // Check allowance without consuming it
  await getEligibleSubscription(userId);

  const existingRequest = await MockInterview.findOne({
    candidate: candidate._id,
    status: "Pending",
  });

  if (existingRequest) {
    throw createError(
      "You already have a pending mock interview request.",
      409
    );
  }

  let request;

  try {
    request = await MockInterview.create({
      candidate: candidate._id,
      requestMessage: requestMessage.trim(),
    });
  } catch (error) {
    if (error.code === 11000) {
      throw createError(
        "You already have a pending mock interview request.",
        409
      );
    }

    throw error;
  }

  try {
    await notifyAdmins({
      title: "New Mock Interview Request",
      message: `${candidate.firstName} ${candidate.lastName} requested a mock interview.`,
      mockInterviewId: request._id,
    });
  } catch (error) {
    // Keep the saved request even if notification delivery fails.
    console.error("Mock interview admin notification failed:", error);
  }

  return request;
};

// Admin request listing
export const getMockInterviewRequests = async (status = "Pending") => {
  const filter = {};

  if (status !== "All") {
    filter.status = status;
  }

  return MockInterview.find(filter)
    .populate({
      path: "candidate",
      select: "firstName lastName phone contactEmail photo headline targetRole",
    })
    .sort({ createdAt: -1 })
    .lean();
};

// Admin approves and schedules, or rejects a request
export const reviewMockInterviewRequest = async (
  requestId,
  adminId,
  payload
) => {
  if (!isValidId(requestId)) {
    throw createError("Invalid mock interview request ID.");
  }

  if (!payload || typeof payload !== "object") {
  throw createError("Request body is required.");
}

const { action } = payload;

  const request = await MockInterview.findOne({
    _id: requestId,
    status: "Pending",
  });

  if (!request) {
    throw createError(
      "Pending mock interview request not found.",
      404
    );
  }

    if (action === "reject") {
    const rejectionReason =
      typeof payload.rejectionReason === "string"
        ? payload.rejectionReason.trim()
        : "";

    request.status = "Rejected";
    request.reviewedBy = adminId;
    request.reviewedAt = new Date();
    request.rejectionReason = rejectionReason;

    await request.save();

    const candidate = await Candidate.findById(
      request.candidate
    ).select("user");

    if (candidate) {
      try {
        await notifyCandidate({
          userId: candidate.user,
          type: "interview_invitation",
          title: "HHS Mock Interview Request Rejected",
          message: rejectionReason
            ? `Your mock interview request was rejected. Reason: ${rejectionReason}`
            : "Your HHS mock interview request was rejected.",
          mockInterviewId: request._id,
        });
      } catch (notificationError) {
        console.error(
          "Mock interview rejection notification failed:",
          notificationError
        );
      }
    }

    return request;
  
  }

  if (action !== "approve") {
    throw createError(
      "Action must be approve or reject."
    );
  }

  const scheduledAt = new Date(payload.scheduledAt);

  if (
    !payload.scheduledAt ||
    Number.isNaN(scheduledAt.getTime()) ||
    scheduledAt <= new Date()
  ) {
    throw createError(
      "Please provide a valid future interview date."
    );
  }

  const interviewType = payload.interviewType;

  if (!["Online", "On-site"].includes(interviewType)) {
    throw createError(
      "Interview type must be Online or On-site."
    );
  }

  const duration = Number(payload.duration ?? 30);

  if (
    !Number.isInteger(duration) ||
    duration < 15 ||
    duration > 240
  ) {
    throw createError(
      "Interview duration must be between 15 and 240 minutes."
    );
  }

  const meetingLink =
    typeof payload.meetingLink === "string"
      ? payload.meetingLink.trim()
      : "";

  const location =
    typeof payload.location === "string"
      ? payload.location.trim()
      : "";

  if (interviewType === "Online" && !meetingLink) {
    throw createError(
      "Meeting link is required for online interviews."
    );
  }

  if (interviewType === "On-site" && !location) {
    throw createError(
      "Interview location is required for on-site interviews."
    );
  }

    const candidateProfile = await Candidate.findById(
    request.candidate
  ).select("user");

  if (!candidateProfile) {
    throw createError("Candidate profile not found.", 404);
  }

  const subscription = await reserveMockInterviewSlot(
    candidateProfile.user
  );

  try {
    const updatedRequest = await MockInterview.findOneAndUpdate(
      {
        _id: requestId,
        status: "Pending",
      },
      {
        $set: {
          status: "Scheduled",
          subscription: subscription._id,
          scheduledAt,
          duration,
          interviewType,
          meetingLink:
            interviewType === "Online" ? meetingLink : "",
          location:
            interviewType === "On-site" ? location : "",
          instructions:
            typeof payload.instructions === "string"
              ? payload.instructions.trim()
              : "",
          reviewedBy: adminId,
          reviewedAt: new Date(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedRequest) {
      throw createError(
        "This request has already been reviewed.",
        409
      );
    }

    const candidate = await Candidate.findById(
  request.candidate
).select("user");

if (candidate) {
  try {
    await notifyCandidate({
      userId: candidate.user,
      type: "interview_invitation",
      title: "HHS Mock Interview Scheduled",
      message: `Your ${interviewType} mock interview has been scheduled.`,
      mockInterviewId: updatedRequest._id,
    });
  } catch (notificationError) {
    console.error(
      "Mock interview scheduling notification failed:",
      notificationError
    );
  }
}

return updatedRequest;
  } catch (error) {
    await releaseMockInterviewSlot(subscription._id);
    throw error;
  }
};

// Admin interview listing
export const getAllMockInterviews = async (status = "All") => {
  const filter = {};

  if (status !== "All") {
    filter.status = status;
  }

  return MockInterview.find(filter)
    .populate({
      path: "candidate",
      select: "firstName lastName phone contactEmail photo headline targetRole",
    })
    .populate("reviewedBy", "email")
    .sort({ scheduledAt: -1, createdAt: -1 })
    .lean();
};

// Candidate response
export const respondToMockInterview = async (
  userId,
  interviewId,
  payload
) => {
  if (!isValidId(interviewId)) {
    throw createError("Invalid mock interview ID.");
  }

  const candidate = await Candidate.findOne({
    user: userId,
  }).select("_id firstName lastName");

  if (!candidate) {
    throw createError("Candidate profile not found.", 404);
  }

  const action = payload.action;

  if (
    !["accept", "decline", "reschedule"].includes(action)
  ) {
    throw createError(
      "Action must be accept, decline or reschedule."
    );
  }

  const interview = await MockInterview.findOne({
    _id: interviewId,
    candidate: candidate._id,
    status: "Scheduled",
  });

  if (!interview) {
    throw createError(
      "Scheduled mock interview not found.",
      404
    );
  }

  if (action === "accept") {
    interview.status = "Accepted";
  }

  if (action === "decline") {
    interview.status = "Declined";
  }

  if (action === "reschedule") {
    interview.status = "Reschedule Requested";

    const requestedDate = new Date(payload.requestedDate);

    if (
      !payload.requestedDate ||
      Number.isNaN(requestedDate.getTime()) ||
      requestedDate <= new Date()
    ) {
      throw createError(
        "Please provide a valid future requested date."
      );
    }

    interview.candidateResponse.requestedDate =
      requestedDate;
  }

  interview.candidateResponse.message =
    typeof payload.message === "string"
      ? payload.message.trim().slice(0, 1000)
      : "";

  interview.candidateResponse.respondedAt = new Date();

  await interview.save();

  await notifyAdmins({
    type: "interview_response",
    title: "Mock Interview Response",
    message: `${candidate.firstName} ${candidate.lastName} ${action}ed the mock interview invitation.`,
    mockInterviewId: interview._id,
  });

  return interview;
};

// Candidate interview history
export const getMyMockInterviews = async (userId) => {
  const candidate = await Candidate.findOne({
    user: userId,
  }).select("_id");

  if (!candidate) {
    throw createError("Candidate profile not found.", 404);
  }

  return MockInterview.find({
    candidate: candidate._id,
  })
    .sort({ createdAt: -1 })
    .lean();
};

// Admin updates an existing interview
export const updateMockInterview = async (
  interviewId,
  payload
) => {
  if (!isValidId(interviewId)) {
    throw createError("Invalid mock interview ID.");
  }

  const interview = await MockInterview.findById(
    interviewId
  );

  if (!interview) {
    throw createError("Mock interview not found.", 404);
  }

  if (
    !["Scheduled", "Accepted", "Reschedule Requested"].includes(
      interview.status
    )
  ) {
    throw createError(
      "This interview cannot be updated in its current status."
    );
  }

  // Rescheduling does not consume another allowance.
  if (payload.scheduledAt !== undefined) {
    const scheduledAt = new Date(payload.scheduledAt);

    if (
      Number.isNaN(scheduledAt.getTime()) ||
      scheduledAt <= new Date()
    ) {
      throw createError(
        "Please provide a valid future interview date."
      );
    }

    interview.scheduledAt = scheduledAt;
    interview.status = "Scheduled";
  }

  if (payload.interviewType !== undefined) {
    if (!["Online", "On-site"].includes(payload.interviewType)) {
      throw createError("Invalid interview type.");
    }

    interview.interviewType = payload.interviewType;
  }

  if (payload.duration !== undefined) {
    const duration = Number(payload.duration);

    if (
      !Number.isInteger(duration) ||
      duration < 15 ||
      duration > 240
    ) {
      throw createError("Invalid interview duration.");
    }

    interview.duration = duration;
  }

 if (payload.meetingLink !== undefined) {
  interview.meetingLink =
    typeof payload.meetingLink === "string"
      ? payload.meetingLink.trim()
      : "";
}

if (payload.location !== undefined) {
  interview.location =
    typeof payload.location === "string"
      ? payload.location.trim()
      : "";
}

if (payload.instructions !== undefined) {
  interview.instructions =
    typeof payload.instructions === "string"
      ? payload.instructions.trim()
      : "";
}

  if (
    interview.interviewType === "Online" &&
    !interview.meetingLink
  ) {
    throw createError("Meeting link is required.");
  }

  if (
    interview.interviewType === "On-site" &&
    !interview.location
  ) {
    throw createError("Interview location is required.");
  }

  if (payload.action === "complete") {
    interview.status = "Completed";
  } else if (payload.action === "cancel") {
    interview.status = "Cancelled";
  }

  await interview.save();

  const candidate = await Candidate.findById(
    interview.candidate
  ).select("user");

  if (candidate && payload.action) {
    await notifyCandidate({
      userId: candidate.user,
      type: "system",
      title: `Mock Interview ${payload.action === "complete" ? "Completed" : "Cancelled"}`,
      message:
        payload.action === "complete"
          ? "Your HHS mock interview has been marked as completed."
          : "Your HHS mock interview has been cancelled.",
      mockInterviewId: interview._id,
    });
  }

  return interview;
};

// Admin submits interview feedback
export const submitMockInterviewFeedback = async (
  interviewId,
  payload
) => {
  if (!isValidId(interviewId)) {
    throw createError("Invalid mock interview ID.");
  }

  const comment =
    typeof payload.comment === "string"
      ? payload.comment.trim()
      : "";

  const rating = Number(payload.rating);

  if (!comment || comment.length > 3000) {
    throw createError("Valid feedback comment is required.");
  }

  if (
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    throw createError("Rating must be between 1 and 5.");
  }

  const interview = await MockInterview.findOne({
    _id: interviewId,
    status: "Completed",
  });

  if (!interview) {
    throw createError(
      "Completed mock interview not found.",
      404
    );
  }

  interview.feedback = {
    comment,
    rating,
    submittedAt: new Date(),
  };

  await interview.save();

  const candidate = await Candidate.findById(
    interview.candidate
  ).select("user");

  if (candidate) {
    await notifyCandidate({
      userId: candidate.user,
      type: "system",
      title: "HHS Mock Interview Feedback",
      message: "Your mock interview feedback is now available.",
      mockInterviewId: interview._id,
    });
  }

  return interview;
};