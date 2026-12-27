import mongoose from "mongoose";

import Candidate from "../models/Candidate.js";
import Subscription from "../models/Subscription.js";
import InternshipRequest from "../models/InternshipRequest.js";
import Internship from "../models/Internship.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getActiveCandidateSubscription = async (userId) => {
  const now = new Date();

  return Subscription.findOne({
    user: userId,
    status: "Active",
    "planSnapshot.type": "Candidate",
    startsAt: { $lte: now },
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
  }).sort({ startsAt: -1, createdAt: -1 });
};

const getInternshipEntitlement = (subscription) => {
  const maxDays = Number(
    subscription?.planSnapshot?.features?.internshipDurationDays ?? 0,
  );

  if (!Number.isInteger(maxDays) || maxDays <= 0) {
    throw createError(
      "Your current subscription does not include an internship entitlement.",
      403,
    );
  }

  if (
    subscription.usage?.internshipStartedAt ||
    subscription.usage?.internshipEndsAt
  ) {
    throw createError(
      "Your internship entitlement has already been used for this subscription.",
      409,
    );
  }

  return maxDays;
};

const validateObjectId = (id, message = "Invalid ID.") => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createError(message, 400);
  }
};

export const createInternshipRequest = async (userId) => {
  const candidate = await Candidate.findOne({ user: userId }).select("_id");

  if (!candidate) {
    throw createError("Candidate profile not found.", 404);
  }

  const subscription = await getActiveCandidateSubscription(userId);

  if (!subscription) {
    throw createError(
      "An active candidate subscription is required to request an internship.",
      403,
    );
  }

  const maxDays = getInternshipEntitlement(subscription);

  // Pending ya Processing request pehle se ho to duplicate request block karein.
  const activeRequest = await InternshipRequest.findOne({
    candidate: candidate._id,
    subscription: subscription._id,
    status: { $in: ["Pending", "Processing"] },
  });

  if (activeRequest) {
    throw createError(
      "Your internship request is already being processed.",
      409,
    );
  }

  // Agar isi subscription par internship approve ho chuki hai to dobara request block karein.
  const approvedRequest = await InternshipRequest.findOne({
    candidate: candidate._id,
    subscription: subscription._id,
    status: "Approved",
  });

  if (approvedRequest) {
    throw createError(
      "An internship has already been approved under this subscription.",
      409,
    );
  }

  // Hamesha new record create hoga. Purani Rejected request change nahi hogi.
  let request;

  try {
    request = await InternshipRequest.create({
      candidate: candidate._id,
      subscription: subscription._id,
      requestedBy: userId,
      status: "Pending",
    });
  } catch (error) {
    // Simultaneous duplicate submissions handle karein.
    if (error.code === 11000) {
      throw createError(
        "Your internship request is already being processed.",
        409,
      );
    }

    throw error;
  }

  try {
    const admins = await User.find({
      role: "admin",
      accountStatus: "active",
    }).select("_id");

    if (admins.length) {
      await Notification.insertMany(
        admins.map((admin) => ({
          recipient: admin._id,
          recipientRole: "admin",
          type: "internship_request",
          title: "New Internship Request",
          message: "A candidate has submitted an internship request.",
          relatedEntity: {
            entityType: "internshipRequest",
            entityId: request._id,
          },
        })),
      );
    }
  } catch (notificationError) {
    console.error(
      "Admin internship request notification failed:",
      notificationError.message,
    );
  }

  return {
    message: "Internship request submitted successfully.",
    maxDurationDays: maxDays,
  };
};

export const getMyInternshipRequests = async (userId) => {
  const candidate = await Candidate.findOne({ user: userId }).select("_id");

  if (!candidate) {
    throw createError("Candidate profile not found.", 404);
  }

  return InternshipRequest.find({
    candidate: candidate._id,
  })
    .populate("subscription", "planSnapshot")
    .populate("internship")
    .sort({ createdAt: -1 });
};

export const getAdminInternshipRequests = async ({
  page = 1,
  limit = 10,
  status = "All",
} = {}) => {
  const currentPage = Math.max(1, Number(page) || 1);
  const pageLimit = Math.min(50, Math.max(1, Number(limit) || 10));

  const filter = {};

  if (status !== "All") {
    const allowedStatuses = ["Pending", "Processing", "Approved", "Rejected"];

    if (!allowedStatuses.includes(status)) {
      throw createError("Invalid internship request status.", 400);
    }

    filter.status = status;
  }

  const [requests, total] = await Promise.all([
    InternshipRequest.find(filter)
      .populate({
        path: "candidate",
        populate: {
          path: "user",
          select: "firstName lastName email",
        },
      })
      .populate("subscription")
      .populate("internship")
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit),

    InternshipRequest.countDocuments(filter),
  ]);

  return {
    requests,
    pagination: {
      total,
      page: currentPage,
      limit: pageLimit,
      totalPages: Math.ceil(total / pageLimit),
    },
  };
};

export const approveInternshipRequest = async (
  requestId,
  adminUserId,
  internshipData,
) => {
  validateObjectId(requestId, "Invalid internship request ID.");

  const {
    title,
    department = "",
    description,
    startDate,
    endDate,
    workMode,
    instructions = "",
  } = internshipData;

  if (!title?.trim() || !description?.trim()) {
    throw createError("Internship title and description are required.");
  }

  if (!["Remote", "On-site", "Hybrid"].includes(workMode)) {
    throw createError("Invalid internship work mode.");
  }

  const parseDateOnly = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
};

const start = parseDateOnly(startDate);
const end = parseDateOnly(endDate);
const now = new Date();

if (!start || !end) {
  throw createError("Please provide valid internship dates.");
}

  // Compare calendar dates instead of exact time.
const today = new Date(
  Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
);

const startDay = start;
const endDay = end;

  if (startDay < today || endDay <= startDay) {
    throw createError(
      "Start date cannot be in the past and end date must be after start date.",
    );
  }

  // Calculate duration using calendar days.
 const durationDays = Math.round(
  (Date.UTC(
    endDay.getUTCFullYear(),
    endDay.getUTCMonth(),
    endDay.getUTCDate(),
  ) -
    Date.UTC(
      startDay.getUTCFullYear(),
      startDay.getUTCMonth(),
      startDay.getUTCDate(),
    )) /
    (1000 * 60 * 60 * 24),
);
  const request = await InternshipRequest.findOneAndUpdate(
    {
      _id: requestId,
      status: "Pending",
    },
    {
      $set: { status: "Processing" },
    },
    { returnDocument: "after" }
  );

  if (!request) {
    throw createError(
      "Internship request not found or already processed.",
      409,
    );
  }

  let reservedSubscription = null;
  let createdInternship = null;

  try {
    const candidate = await Candidate.findById(request.candidate).select(
      "user",
    );

    if (!candidate) {
      throw createError("Candidate profile not found.", 404);
    }

    const subscription = await Subscription.findOne({
      _id: request.subscription,
      user: candidate.user,
      status: "Active",
      "planSnapshot.type": "Candidate",
      startsAt: { $lte: now },
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
      "usage.internshipStartedAt": null,
      "usage.internshipEndsAt": null,
      "planSnapshot.features.internshipDurationDays": {
        $gte: durationDays,
      },
    });

    if (!subscription) {
      throw createError(
        "Subscription is inactive, expired, or its internship entitlement is unavailable.",
        409,
      );
    }

    const maxDays = getInternshipEntitlement(subscription);

    if (durationDays > maxDays) {
      throw createError(
        `Internship duration cannot exceed ${maxDays} days.`,
        400,
      );
    }

    reservedSubscription = await Subscription.findOneAndUpdate(
      {
        _id: subscription._id,
        user: candidate.user,
        status: "Active",
        "planSnapshot.type": "Candidate",
        startsAt: { $lte: now },
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
        "usage.internshipStartedAt": null,
        "usage.internshipEndsAt": null,
        "planSnapshot.features.internshipDurationDays": {
          $gte: durationDays,
        },
        
      },
      {
        $set: {
          "usage.internshipStartedAt": start,
          "usage.internshipEndsAt": end,
        },
      },
      { returnDocument: "after" }
    );

    if (!reservedSubscription) {
      throw createError("Internship entitlement has already been used.", 409);
    }

    createdInternship = await Internship.create({
      candidate: request.candidate,
      subscription: request.subscription,
      request: request._id,
      title: title.trim(),
      department: department.trim(),
      description: description.trim(),
      startDate: start,
      endDate: end,
      durationDays,
      workMode,
      instructions: instructions.trim(),
      assignedBy: adminUserId,
      status: start > now ? "Upcoming" : "Active",
    });

    request.status = "Approved";
    request.internship = createdInternship._id;
    request.adminResponse = {
      message: "Internship approved and assigned successfully.",
      reviewedBy: adminUserId,
      reviewedAt: new Date(),
    };

    await request.save();

    try {
      await Notification.create({
        recipient: candidate.user,
        recipientRole: "candidate",
        type: "internship_update",
        title: "Internship Approved",
        message: `Your internship "${title.trim()}" has been approved.`,
        relatedEntity: {
          entityType: "internship",
          entityId: createdInternship._id,
        },
      });
    } catch (notificationError) {
      console.error(
        "Internship approval notification failed:",
        notificationError.message,
      );
    }

    return {
      request,
      internship: createdInternship,
    };
  } catch (error) {
    if (createdInternship) {
      await Internship.deleteOne({ _id: createdInternship._id });
    }

    if (reservedSubscription) {
      await Subscription.updateOne(
        {
          _id: reservedSubscription._id,
          "usage.internshipStartedAt": start,
          "usage.internshipEndsAt": end,
        },
        {
          $set: {
            "usage.internshipStartedAt": null,
            "usage.internshipEndsAt": null,
          },
        },
      );
    }

    await InternshipRequest.updateOne(
      {
        _id: requestId,
        status: "Processing",
      },
      {
        $set: { status: "Pending" },
      },
    );

    throw error;
  }
};

export const rejectInternshipRequest = async (
  requestId,
  adminUserId,
  message = "",
) => {
  validateObjectId(requestId, "Invalid internship request ID.");

  if (typeof message !== "string" || message.length > 2000) {
    throw createError("Rejection message cannot exceed 2000 characters.");
  }

  const request = await InternshipRequest.findOneAndUpdate(
    {
      _id: requestId,
      status: "Pending",
    },
    {
      $set: {
        status: "Rejected",
        adminResponse: {
          message: message.trim(),
          reviewedBy: adminUserId,
          reviewedAt: new Date(),
        },
      },
    },
    { returnDocument: "after" }
  );

  if (!request) {
    throw createError(
      "Internship request not found or already processed.",
      409,
    );
  }

  const candidate = await Candidate.findById(request.candidate).select("user");

  if (candidate?.user) {
    try {
      await Notification.create({
        recipient: candidate.user,
        recipientRole: "candidate",
        type: "internship_update",
        title: "Internship Request Rejected",
        message: message.trim()
          ? `Your internship request was rejected: ${message.trim()}`
          : "Your internship request was rejected by HHS Admin.",
        relatedEntity: {
          entityType: "internshipRequest",
          entityId: request._id,
        },
      });
    } catch (notificationError) {
      console.error(
        "Internship rejection notification failed:",
        notificationError.message,
      );
    }
  }

  return {
    request,
    message: "Internship request rejected successfully.",
  };
};

export const getMyInternships = async (userId) => {
  const candidate = await Candidate.findOne({ user: userId }).select("_id");

  if (!candidate) {
    throw createError("Candidate profile not found.", 404);
  }

  return Internship.find({
    candidate: candidate._id,
  })
    .populate({
      path: "assignedBy",
      select: "firstName lastName email",
    })
    .populate({
      path: "subscription",
      select: "planSnapshot",
    })
    .sort({ createdAt: -1 });
};
