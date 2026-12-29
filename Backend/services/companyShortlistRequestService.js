import mongoose from "mongoose";

import CompanyShortlistRequest from "../models/CompanyShortlistRequest.js";
import Application from "../models/Application.js";
import Company from "../models/Company.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import Subscription from "../models/Subscription.js";
// Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
// import { emitToUser } from "../socket/socketServer.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const reserveCompanyShortlistSlot = async (userId) => {
  const now = new Date();

  const subscription = await Subscription.findOne({
    user: userId,
    status: "Active",
    "planSnapshot.type": "Companies",
    startsAt: { $lte: now },
    $or: [
      { expiresAt: null },
      { expiresAt: { $gt: now } },
    ],
  })
    .sort({ startsAt: -1, createdAt: -1 })
    .select("_id planSnapshot.features")
    .lean();

  if (!subscription) {
    throw createError("No active company subscription found.", 403);
  }

  const shortlistLimit = Number(
    subscription.planSnapshot?.features?.candidateShortlistLimit
  );

  if (!Number.isInteger(shortlistLimit) || shortlistLimit <= 0) {
    throw createError(
      "Your current plan does not allow candidate shortlisting.",
      403
    );
  }

  const reserved = await Subscription.findOneAndUpdate(
    {
      _id: subscription._id,
      status: "Active",
      startsAt: { $lte: now },
      $and: [
        {
          $or: [
            { expiresAt: null },
            { expiresAt: { $gt: now } },
          ],
        },
      ],
      $expr: {
        $lt: [
          { $ifNull: ["$usage.candidateShortlistsUsed", 0] },
          shortlistLimit,
        ],
      },
    },
    {
      $inc: {
        "usage.candidateShortlistsUsed": 1,
      },
    },
    { returnDocument: "after" }
  );

  if (!reserved) {
    throw createError(
      `You have reached your candidate shortlist limit (${shortlistLimit}).`,
      403
    );
  }

  return reserved._id;
};

const releaseCompanyShortlistSlot = async (subscriptionId) => {
  if (!subscriptionId) return;

  await Subscription.updateOne(
    {
      _id: subscriptionId,
      "usage.candidateShortlistsUsed": { $gt: 0 },
    },
    {
      $inc: {
        "usage.candidateShortlistsUsed": -1,
      },
    }
  );
};

// Company sends a request to HHS Admin to shortlist a candidate
export const createCompanyShortlistRequest = async (userId, applicationId) => {
  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    throw createError("Invalid application ID.", 400);
  }

  const company = await Company.findOne({ user: userId });

  if (!company) {
    throw createError("Company profile not found.", 404);
  }

  if (company.verificationStatus !== "approved") {
    throw createError(
      "Your company must be verified before sending shortlist requests.",
      403,
    );
  }

  const application = await Application.findOne({
    _id: applicationId,
    company: company._id,
  })
    .populate("candidate", "firstName lastName")
    .populate("job", "title");

  if (!application) {
    throw createError(
      "Application not found or you do not have permission to access it.",
      404,
    );
  }

  if (["Shortlisted", "Rejected", "Hired"].includes(application.status)) {
    throw createError(
      `A shortlist request cannot be sent for an application with status ${application.status}.`,
      409,
    );
  }

  let shortlistRequest = await CompanyShortlistRequest.findOne({
    application: application._id,
  });

    if (shortlistRequest) {
    if (shortlistRequest.status === "Pending") {
      throw createError(
        "A shortlist request for this application is already pending.",
        409,
      );
    }

    if (shortlistRequest.status === "Processing") {
      throw createError(
        "This shortlist request is currently being processed by HHS Admin.",
        409,
      );
    }

    if (shortlistRequest.status === "Approved") {
      throw createError(
        "This application has already been shortlisted through an admin request.",
        409,
      );
    }

    // Reuse a previously rejected request
    shortlistRequest.status = "Pending";
    shortlistRequest.adminResponse = {
      message: "",
      reviewedBy: null,
      reviewedAt: null,
    };
    shortlistRequest.quotaConsumed = false;

    await shortlistRequest.save();
  } else {
    try {
      shortlistRequest = await CompanyShortlistRequest.create({
        company: company._id,
        application: application._id,
        candidate: application.candidate._id,
        requestedBy: userId,
      });
    } catch (error) {
      // Handle duplicate requests created at the same time
      if (error.code === 11000) {
        throw createError(
          "A shortlist request for this application already exists.",
          409,
        );
      }

      throw error;
    }
  }

  // Notify all active HHS admins
  const admins = await User.find({
    role: "admin",
    accountStatus: "active",
  }).select("_id");

  if (admins.length > 0) {
    const candidateName =
      [application.candidate?.firstName, application.candidate?.lastName]
        .filter(Boolean)
        .join(" ") || "A candidate";

    const jobTitle = application.job?.title || "a job";

    await Notification.insertMany(
      admins.map((admin) => ({
        recipient: admin._id,
        recipientRole: "admin",
        type: "shortlist_request",
        title: "New Candidate Shortlist Request",
        message: `${company.brandName || company.legalName} has requested HHS to shortlist ${candidateName} for ${jobTitle}.`,
        relatedEntity: {
          entityType: "shortlistRequest",
          entityId: shortlistRequest._id,
        },
      })),
    );
  }

  return shortlistRequest;
};

// Admin accepts a company shortlist request for review
export const approveCompanyShortlistRequest = async (
  adminUserId,
  requestId,
  message = "",
) => {
  if (!mongoose.isValidObjectId(requestId)) {
    throw createError("Invalid shortlist request ID.", 400);
  }

  if (typeof message !== "string" || message.length > 2000) {
    throw createError("Invalid admin response message.", 400);
  }

  const processingRequest = await CompanyShortlistRequest.findOneAndUpdate(
    {
      _id: requestId,
      status: "Pending",
      quotaConsumed: false,
    },
    {
      $set: {
        status: "Processing",
        adminResponse: {
          message: message.trim(),
          reviewedBy: null,
          reviewedAt: null,
        },
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!processingRequest) {
    throw createError(
      "This request is no longer pending or has already been processed.",
      409,
    );
  }

  return processingRequest;
};


// Admin finally shortlists a candidate after reviewing the request
export const shortlistCompanyShortlistRequest = async (
  adminUserId,
  requestId,
  message = "",
) => {
  if (!mongoose.isValidObjectId(requestId)) {
    throw createError("Invalid shortlist request ID.", 400);
  }

  if (typeof message !== "string" || message.length > 2000) {
    throw createError("Invalid admin response message.", 400);
  }

  const shortlistRequest = await CompanyShortlistRequest.findOne({
    _id: requestId,
    status: "Processing",
    quotaConsumed: false,
  }).lean();

  if (!shortlistRequest) {
    throw createError(
      "This request is not in Processing status or has already been processed.",
      409,
    );
  }

  const [company, application] = await Promise.all([
    Company.findById(shortlistRequest.company)
      .select("user")
      .lean(),

    Application.findOne({
      _id: shortlistRequest.application,
      company: shortlistRequest.company,
      candidate: shortlistRequest.candidate,
    }).lean(),
  ]);

  if (!company) {
    throw createError("Company not found.", 404);
  }

  if (!application) {
    throw createError("Application not found.", 404);
  }

  if (!["Pending", "Under Review", "On-Hold"].includes(application.status)) {
    throw createError(
      "This application cannot be shortlisted in its current status.",
      409,
    );
  }

  let reservedSubscriptionId = null;
  let applicationUpdated = false;

  const now = new Date();

  try {
    // Reserve quota only at the final Shortlisted decision
    reservedSubscriptionId = await reserveCompanyShortlistSlot(
      company.user,
    );

    // Atomically update the application to prevent duplicate shortlisting
    const updatedApplication = await Application.findOneAndUpdate(
      {
        _id: application._id,
        company: company._id,
        candidate: shortlistRequest.candidate,
        status: { $in: ["Pending", "Under Review", "On-Hold"] },
        shortlistQuotaConsumed: { $ne: true },
      },
      {
        $set: {
          status: "Shortlisted",
          statusUpdatedAt: now,
          shortlistQuotaConsumed: true,
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    if (!updatedApplication) {
      throw createError(
        "This application has already been processed.",
        409,
      );
    }

    applicationUpdated = true;

    // Complete the shortlist request
    const shortlistedRequest =
      await CompanyShortlistRequest.findOneAndUpdate(
        {
          _id: requestId,
          status: "Processing",
          quotaConsumed: false,
        },
        {
          $set: {
            status: "Shortlisted",
            quotaConsumed: true,
            adminResponse: {
              message: message.trim(),
              reviewedBy: adminUserId,
              reviewedAt: now,
            },
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
        },
      );

    if (!shortlistedRequest) {
      throw createError(
        "The shortlist request has already been processed.",
        409,
      );
    }

    // Final operation succeeded; keep the reserved quota
    reservedSubscriptionId = null;

    return shortlistedRequest;
  } catch (error) {
    // Roll back only the application update made by this operation
    if (applicationUpdated) {
      await Application.updateOne(
        {
          _id: application._id,
          status: "Shortlisted",
          shortlistQuotaConsumed: true,
          statusUpdatedAt: now,
        },
        {
          $set: {
            status: application.status,
            statusUpdatedAt: application.statusUpdatedAt || null,
            shortlistQuotaConsumed:
              application.shortlistQuotaConsumed || false,
          },
        },
      ).catch(() => {});
    }

    // Release quota if the final operation failed
    if (reservedSubscriptionId) {
      await releaseCompanyShortlistSlot(
        reservedSubscriptionId,
      ).catch(() => {});
    }

    throw error;
  }
};


// Admin rejects a company shortlist request
export const rejectCompanyShortlistRequest = async (
  adminUserId,
  requestId,
  message = ""
) => {
  if (!mongoose.isValidObjectId(requestId)) {
    throw createError("Invalid shortlist request ID.", 400);
  }

  if (typeof message !== "string" || message.length > 2000) {
    throw createError("Invalid admin response message.", 400);
  }

  const rejectedRequest = await CompanyShortlistRequest.findOneAndUpdate(
    {
      _id: requestId,
      status: "Processing",
      quotaConsumed: false,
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
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!rejectedRequest) {
    throw createError(
      "This request is no longer pending or has already been processed.",
      409
    );
  }

  return rejectedRequest;
};

// Get shortlist requests submitted by the logged-in company
export const getMyCompanyShortlistRequests = async (userId) => {
  const company = await Company.findOne({ user: userId });

  if (!company) {
    throw createError("Company profile not found.", 404);
  }

  const requests = await CompanyShortlistRequest.find({
    company: company._id,
  })
    .select("application status adminResponse")
    .populate("application", "_id")
    .sort({ updatedAt: -1 });

  return requests;
};