import mongoose from "mongoose";

import CompanyShortlistRequest from "../models/CompanyShortlistRequest.js";
import Application from "../models/Application.js";
import Company from "../models/Company.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import Subscription from "../models/Subscription.js";
import { emitToUser } from "../socket/socketServer.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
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

// Admin approves a company shortlist request
export const approveCompanyShortlistRequest = async (
  adminUserId,
  requestId,
  message = "",
) => {
  let originalApplicationStatus = null;

  if (!mongoose.isValidObjectId(requestId)) {
    throw createError("Invalid shortlist request ID.", 400);
  }

  if (typeof message !== "string" || message.length > 2000) {
    throw createError("Invalid admin response message.", 400);
  }

  // Claim the request to prevent simultaneous approvals.
  const request = await CompanyShortlistRequest.findOneAndUpdate(
    {
      _id: requestId,
      status: "Pending",
      quotaConsumed: false,
    },
    {
      $set: { status: "Processing" },
    },
    { new: true },
  );

  if (!request) {
    throw createError(
      "This request is no longer pending or has already been processed.",
      409,
    );
  }

  let subscriptionId = null;
  let applicationUpdated = false;

  try {
   const company = await Company.findById(request.company);

if (!company) {
  throw createError("Company not found.", 404);
}

const application = await Application.findOne({
  _id: request.application,
  company: request.company,
});

    if (
      !application ||
      ["Shortlisted", "Rejected", "Hired"].includes(application.status) ||
      application.shortlistQuotaConsumed
    ) {
      throw createError(
        "This application is no longer eligible for admin shortlisting.",
        409,
      );
    }

    originalApplicationStatus = application.status;

  

    const now = new Date();

    const subscription = await Subscription.findOne({
      user: company.user,
      status: "Active",
      "planSnapshot.type": "Companies",
      startsAt: { $lte: now },
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
      .sort({ startsAt: -1, createdAt: -1 })
      .select("_id planSnapshot.features")
      .lean();

    if (!subscription) {
      throw createError("Company has no active subscription.", 403);
    }

    const shortlistLimit = Number(
      subscription.planSnapshot?.features?.candidateShortlistLimit,
    );

    if (!Number.isInteger(shortlistLimit) || shortlistLimit <= 0) {
      throw createError(
        "This company's plan does not allow candidate shortlisting.",
        403,
      );
    }

    // Reserve exactly one shortlist slot.
    const reserved = await Subscription.findOneAndUpdate(
      {
        _id: subscription._id,
        status: "Active",
        startsAt: { $lte: now },
        $and: [
          {
            $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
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
      { new: true },
    );

    if (!reserved) {
      throw createError(
        `Company has reached its shortlist limit (${shortlistLimit}).`,
        403,
      );
    }

    subscriptionId = reserved._id;

    // Shortlist only if the application is still eligible.
    const updatedApplication = await Application.findOneAndUpdate(
      {
        _id: request.application,
        company: request.company,
        status: originalApplicationStatus,
        shortlistQuotaConsumed: { $ne: true },
      },
      {
        $set: {
          status: "Shortlisted",
          statusUpdatedAt: new Date(),
          shortlistQuotaConsumed: true,
        },
      },
      { new: true, runValidators: true },
    );

    if (!updatedApplication) {
      throw createError(
        "This application is no longer eligible for admin shortlisting.",
        409,
      );
    }

    applicationUpdated = true;

    const approvedRequest = await CompanyShortlistRequest.findOneAndUpdate(
      {
        _id: requestId,
        status: "Processing",
        quotaConsumed: false,
      },
      {
        $set: {
          status: "Approved",
          quotaConsumed: true,
          adminResponse: {
            message: message.trim(),
            reviewedBy: adminUserId,
            reviewedAt: new Date(),
          },
        },
      },
      { new: true },
    );

    if (!approvedRequest) {
      throw createError("Could not finalize the shortlist request.", 409);
    }

    return approvedRequest;
  } catch (error) {
    // Roll back application status if it was updated.
    if (applicationUpdated) {
      await Application.updateOne(
        {
          _id: request.application,
          company: request.company,
          status: "Shortlisted",
          shortlistQuotaConsumed: true,
        },
        {
          $set: {
            status: originalApplicationStatus,
            statusUpdatedAt: new Date(),
            shortlistQuotaConsumed: false,
          },
        },
      );
    }

    // Release reserved quota if approval failed.
    if (subscriptionId) {
      await Subscription.updateOne(
        {
          _id: subscriptionId,
          "usage.candidateShortlistsUsed": { $gt: 0 },
        },
        {
          $inc: {
            "usage.candidateShortlistsUsed": -1,
          },
        },
      );
    }

    await CompanyShortlistRequest.updateOne(
      { _id: requestId, status: "Processing" },
      { $set: { status: "Pending" } },
    );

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
      status: "Pending",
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
      new: true,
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