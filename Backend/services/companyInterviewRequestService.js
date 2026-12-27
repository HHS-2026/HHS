
import mongoose from "mongoose";

import CompanyInterviewRequest from "../models/CompanyInterviewRequest.js";
import Application from "../models/Application.js";
import Company from "../models/Company.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import Interview from "../models/Interview.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const validateObjectId = (id, message) => {
  if (!mongoose.isValidObjectId(id)) {
    throw createError(message, 400);
  }
};

// Company requests Admin to conduct an interview
export const createCompanyInterviewRequest = async (
  userId,
  applicationId,
) => {
  if (!mongoose.isValidObjectId(applicationId)) {
    throw createError("Invalid application ID.", 400);
  }

  const company = await Company.findOne({ user: userId });

  if (!company) {
    throw createError("Company profile not found.", 404);
  }

 if (company.verificationStatus !== "approved") {
    throw createError("Your company must be approved first.", 403);
  }

  const application = await Application.findOne({
    _id: applicationId,
    company: company._id,
  }).populate("candidate", "user firstName lastName");

  if (!application) {
    throw createError("Application not found.", 404);
  }

  if (!application.candidate || !application.candidate.user) {
    throw createError("Candidate profile not found.", 404);
  }

  // Prevent new Admin request while an active interview exists
const activeInterview = await Interview.findOne({
  application: application._id,
  status: {
    $in: ["Scheduled", "Accepted", "Reschedule Requested"],
  },
});

if (activeInterview) {
  throw createError(
    "An active interview already exists for this application. A new request can be sent after it is completed, cancelled, or declined.",
    409,
  );
}

  
let request = await CompanyInterviewRequest.findOne({
  application: application._id,
});

if (request) {
  if (["Pending", "Processing"].includes(request.status)) {
    throw createError(
      "An active interview request already exists for this application.",
      409,
    );
  }

  request.status = "Pending";
  request.requestedBy = userId;
  request.adminResponse = {
    message: "",
    reviewedBy: null,
    reviewedAt: null,
  };
  request.interview = null;

  await request.save();
} else {
  try {
    request = await CompanyInterviewRequest.create({
      company: company._id,
      application: application._id,
      candidate: application.candidate._id,
      requestedBy: userId,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw createError(
        "An interview request already exists for this application.",
        409,
      );
    }

    throw error;
  }
}


  const admins = await User.find({
    role: "admin",
    accountStatus: "active",
  }).select("_id");

  const candidateName =
    `${application.candidate.firstName} ${application.candidate.lastName}`;

  const notifications = admins.map((admin) => ({
    recipient: admin._id,
    recipientRole: "admin",
    type: "interview_request",
    title: "New Interview Request",
    message: `${company.brandName} has requested an interview for ${candidateName}.`,
    relatedEntity: {
      entityType: "interviewRequest",
      entityId: request._id,
    },
  }));

  if (notifications.length) {
    try {
      await Notification.insertMany(notifications);
    } catch (notificationError) {
      console.error(
        "Admin interview request notifications failed:",
        notificationError.message,
      );
    }
  }

  return request;
};


export const approveCompanyInterviewRequest = async (
  adminId,
  requestId,
  interviewData,
) => {
  if (!mongoose.isValidObjectId(requestId)) {
    throw createError("Invalid interview request ID.", 400);
  }

  const {
    scheduledAt,
    duration = 30,
    interviewType,
    meetingLink = "",
    location = "",
    instructions = "",
    message = "",
  } = interviewData;

  const scheduleDate = new Date(scheduledAt);

  if (!scheduledAt || Number.isNaN(scheduleDate.getTime()) || scheduleDate <= new Date()) {
    throw createError("Interview date and time must be in the future.", 400);
  }

  if (!Number.isInteger(Number(duration)) || Number(duration) < 15 || Number(duration) > 240) {
    throw createError("Interview duration must be between 15 and 240 minutes.", 400);
  }

  if (!["Online", "On-site"].includes(interviewType)) {
    throw createError("Interview type must be Online or On-site.", 400);
  }

  if (interviewType === "Online" && !meetingLink.trim()) {
    throw createError("Meeting link is required for online interviews.", 400);
  }

  if (interviewType === "On-site" && !location.trim()) {
    throw createError("Location is required for on-site interviews.", 400);
  }

  if (typeof instructions !== "string" || instructions.length > 2000) {
    throw createError("Instructions cannot exceed 2000 characters.", 400);
  }

  const request = await CompanyInterviewRequest.findOneAndUpdate(
    { _id: requestId, status: "Pending" },
    { $set: { status: "Processing" } },
    { returnDocument: "after" }
  );

  if (!request) {
    throw createError(
      "Request not found or has already been processed.",
      409,
    );
  }

  let interview;

  try {
    const application = await Application.findOne({
  _id: request.application,
  company: request.company,
  candidate: request.candidate,
}).populate("candidate", "user");

    if (!application) {
      throw createError("Related application not found.", 404);
    }

    const existingInterview = await Interview.findOne({
      application: request.application,
      status: {
        $in: ["Scheduled", "Accepted", "Reschedule Requested"],
      },
    });

    if (existingInterview) {
      throw createError(
        "An active interview already exists for this application.",
        409,
      );
    }

    interview = await Interview.create({
      application: application._id,
      candidate: request.candidate,
      job: application.job,
      company: request.company,
      scheduledAt: scheduleDate,
      duration: Number(duration),
      interviewType,
      meetingLink: interviewType === "Online" ? meetingLink.trim() : "",
      location: interviewType === "On-site" ? location.trim() : "",
      instructions: instructions.trim(),
      createdBy: adminId,
    });

    request.status = "Approved";
    request.interview = interview._id;
    request.adminResponse = {
      message: message.trim(),
      reviewedBy: adminId,
      reviewedAt: new Date(),
    };

    await request.save();

 try {
  await Notification.create({
    recipient: application.candidate.user,
    recipientRole: "candidate",
    type: "interview_invitation",
    title: "Interview Invitation",
    message: "HHS Admin has scheduled an interview for your application.",
    relatedEntity: {
      entityType: "interview",
      entityId: interview._id,
    },
  });
} catch (notificationError) {
  console.error(
    "Candidate interview notification failed:",
    notificationError.message,
  );
}

    return await CompanyInterviewRequest.findById(request._id)
      .populate("company", "brandName")
      .populate("candidate", "firstName lastName")
      .populate("application")
      .populate("interview");
  } catch (error) {
    if (interview) {
      await Interview.findByIdAndDelete(interview._id).catch(() => {});
    }

    await CompanyInterviewRequest.updateOne(
      { _id: requestId, status: "Processing" },
      {
        $set: { status: "Pending" },
        $unset: { interview: "" },
      },
    );

    throw error;
  }
};


export const rejectCompanyInterviewRequest = async (
  adminId,
  requestId,
  message = "",
) => {
  if (!mongoose.isValidObjectId(requestId)) {
    throw createError("Invalid interview request ID.", 400);
  }

  if (typeof message !== "string" || message.length > 1000) {
    throw createError("Rejection message cannot exceed 1000 characters.", 400);
  }

  const request = await CompanyInterviewRequest.findOneAndUpdate(
    {
      _id: requestId,
      status: "Pending",
    },
    {
      $set: {
        status: "Rejected",
        adminResponse: {
          message: message.trim(),
          reviewedBy: adminId,
          reviewedAt: new Date(),
        },
      },
    },
    { returnDocument: "after" }
  )
    .populate("company", "brandName")
    .populate("candidate", "firstName lastName")
    .populate("application");

  if (!request) {
    throw createError(
      "Request not found or has already been processed.",
      409,
    );
  }

  return request;
};


export const getCompanyInterviewRequests = async ({
  status = "Pending",
  page = 1,
  limit = 10,
} = {}) => {
  const allowedStatuses = [
    "Pending",
    "Processing",
    "Approved",
    "Rejected",
  ];

  if (!allowedStatuses.includes(status) && status !== "All") {
    throw createError("Invalid interview request status.", 400);
  }

  const currentPage = Math.max(1, Number(page) || 1);
  const pageLimit = Math.min(50, Math.max(1, Number(limit) || 10));

  const filter = status === "All" ? {} : { status };

  const [requests, total] = await Promise.all([
    CompanyInterviewRequest.find(filter)
      .populate(
  "company",
  "brandName companyName name user verificationStatus"
)
.populate({
  path: "company",
  populate: {
    path: "user",
    select: "firstName lastName email",
  },
})
      .populate("candidate", "firstName lastName")
      .populate("application", "status job")
      .populate("application.job", "title")
      .populate("requestedBy", "firstName lastName email")
      .populate("adminResponse.reviewedBy", "firstName lastName")
      .populate("interview")
      .populate({
  path: "application",
  populate: {
    path: "job",
    select: "title",
  },
})
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit)
      .lean(),

    CompanyInterviewRequest.countDocuments(filter),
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

// Get interview requests belonging to the logged-in company
export const getMyCompanyInterviewRequests = async (
  userId,
  {
    status = "All",
    page = 1,
    limit = 10,
  } = {}
) => {
  const allowedStatuses = [
    "Pending",
    "Processing",
    "Approved",
    "Rejected",
  ];

  if (!allowedStatuses.includes(status) && status !== "All") {
    throw createError("Invalid interview request status.", 400);
  }

  const company = await Company.findOne({ user: userId });

  if (!company) {
    throw createError("Company profile not found.", 404);
  }

  const currentPage = Math.max(1, Number(page) || 1);
  const pageLimit = Math.min(50, Math.max(1, Number(limit) || 10));

  const filter = {
    company: company._id,
    ...(status === "All" ? {} : { status }),
  };

  const [requests, total] = await Promise.all([
    CompanyInterviewRequest.find(filter)
      .populate("company", "brandName")
      .populate("candidate", "firstName lastName")
      .populate({
        path: "application",
        select: "status job",
        populate: {
          path: "job",
          select: "title",
        },
      })
      .populate("requestedBy", "firstName lastName email")
      .populate("adminResponse.reviewedBy", "firstName lastName")
      .populate("interview")
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit)
      .lean(),

    CompanyInterviewRequest.countDocuments(filter),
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
