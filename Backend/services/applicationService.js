
import mongoose from "mongoose";

import Application from "../models/Application.js";
import Candidate from "../models/Candidate.js";
import Company from "../models/Company.js";
import Job from "../models/Job.js";
import Recommendation from "../models/Recommendation.js";
import Subscription from "../models/Subscription.js";

const releaseQuotaSafely = async (releaseFn, reservation, context) => {
  try {
    await releaseFn(reservation);
  } catch (releaseError) {
    console.error(
      `[${context}] Quota release failed:`,
      releaseError
    );
  }
};

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getPakistanDateKey = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
const reserveDailyApplicationSlot = async (userId) => {
  const now = new Date();
  const today = getPakistanDateKey(now);

  const subscription = await Subscription.findOne({
    user: userId,
    status: "Active",
    "planSnapshot.type": "Candidate",
    startsAt: { $lte: now },
    $and: [
      {
        $or: [
          { expiresAt: null },
          { expiresAt: { $gt: now } },
        ],
      },
    ],
  })
    .sort({ startsAt: -1, createdAt: -1 })
    .select("_id planSnapshot.features")
    .lean();

  if (!subscription) {
    throw createError("No active candidate subscription found.", 403);
  }

  const features = subscription.planSnapshot?.features || {};

  if (features.unlimitedDailyJobApplications === true) {
    return null;
  }

  const dailyLimit = Number(features.dailyJobApplicationLimit);

  if (!Number.isInteger(dailyLimit) || dailyLimit <= 0) {
    throw createError("Your current plan does not allow job applications.", 403);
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
        {
          $or: [
            { "usage.applicationDay": { $ne: today } },
            {
              $expr: {
                $lt: [
                  { $ifNull: ["$usage.dailyJobApplicationCount", 0] },
                  dailyLimit,
                ],
              },
            },
          ],
        },
      ],
    },
    [
      {
        $set: {
          "usage.applicationDay": today,
          "usage.dailyJobApplicationCount": {
            $cond: [
              { $eq: ["$usage.applicationDay", today] },
              {
                $add: [
                  { $ifNull: ["$usage.dailyJobApplicationCount", 0] },
                  1,
                ],
              },
              1,
            ],
          },
        },
      },
    ],
   {
  new: true,
}
  );

  if (!reserved) {
    throw createError(
      `You have reached your daily application limit (${dailyLimit}). Try again tomorrow.`,
      403
    );
  }

  return {
    subscriptionId: subscription._id,
    applicationDay: today,
  };
};

const releaseDailyApplicationSlot = async (reservation) => {
  if (!reservation) return;

  await Subscription.updateOne(
    {
      _id: reservation.subscriptionId,
      "usage.applicationDay": reservation.applicationDay,
      "usage.dailyJobApplicationCount": { $gt: 0 },
    },
    {
      $inc: {
        "usage.dailyJobApplicationCount": -1,
      },
    }
  );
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
    { new: true }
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



const validateObjectId = (id, message) => {
  if (!mongoose.isValidObjectId(id)) {
    throw createError(message, 400);
  }
};

// Submit an application
export const submitJobApplication = async (
  userId,
  jobId,
  coverLetter = ""
) => {
  validateObjectId(jobId, "Invalid job ID.");

  if (
    typeof coverLetter !== "string" ||
    coverLetter.length > 3000
  ) {
    throw createError("Invalid cover letter.", 400);
  }

  const candidate = await Candidate.findOne({ user: userId });

  if (!candidate) {
    throw createError("Please complete your candidate profile first.", 404);
  }

  if (candidate.profileStatus !== "Published") {
    throw createError(
      "Please publish your candidate profile before applying.",
      403
    );
  }

  const job = await Job.findById(jobId);

  if (!job) {
    throw createError("Job not found.", 404);
  }

  if (job.status !== "Published") {
    throw createError("You can only apply for published jobs.", 400);
  }

  const company = await Company.findOne({
    _id: job.company,
    verificationStatus: "approved",
  });

  if (!company) {
    throw createError(
      "This company's job is not available for applications.",
      403
    );
  }

  if (
    job.applicationDeadline &&
    job.applicationDeadline <= new Date()
  ) {
    throw createError("The application deadline has passed.", 400);
  }

  // Check duplicate applications before reserving a daily slot.
  const existingApplication = await Application.exists({
    candidate: candidate._id,
    job: job._id,
  });

  if (existingApplication) {
    throw createError("You have already applied for this job.", 409);
  }

  // Reserve the subscription's daily application allowance.
  const reservation = await reserveDailyApplicationSlot(userId);

  try {
    return await Application.create({
      candidate: candidate._id,
      job: job._id,
      company: job.company,
      coverLetter: coverLetter.trim(),
    });
  } catch (error) {
    await releaseQuotaSafely(
      releaseDailyApplicationSlot,
      reservation,
      "Daily Application"
    );

    if (error.code === 11000) {
      throw createError("You have already applied for this job.", 409);
    }

    throw error;
  }
};

// Get applications submitted by logged-in candidate
export const getCandidateApplications = async (userId) => {
  const candidate = await Candidate.findOne({ user: userId });

  if (!candidate) {
    throw createError("Candidate profile not found.", 404);
  }

  return Application.find({ candidate: candidate._id })
    .populate("job", "title employmentType workMode location status")
    .populate("company", "brandName legalName")
    .sort({ createdAt: -1 });
};

// Get applications received by logged-in company

// Get applications received by logged-in company
export const getCompanyApplications = async (
  userId,
  { status, page = 1, limit = 10 } = {}
) => {
  const company = await Company.findOne({ user: userId });

  if (!company) {
    throw createError("Company profile not found.", 404);
  }

  const currentPage = Math.max(1, Number(page) || 1);
  const pageLimit = Math.min(50, Math.max(1, Number(limit) || 10));

  const filter = { company: company._id };

  const allowedStatuses = [
    "Pending",
    "Under Review",
    "On-Hold",
    "Shortlisted",
    "Rejected",
    "Hired",
  ];

  if (status && status !== "All") {
    if (!allowedStatuses.includes(status)) {
      throw createError("Invalid application status.", 400);
    }

    filter.status = status;
  }

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate({
        path: "candidate",
        select: "firstName lastName phone photo headline",
        populate: {
          path: "user",
          select: "email",
        },
      })
      .populate("job", "title employmentType workMode")
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit)
      .lean(),

    Application.countDocuments(filter),
  ]);

  // Collect candidate IDs from received applications
  const candidateIds = [
    ...new Set(
      applications
        .filter((application) => application.candidate?._id)
        .map((application) => application.candidate._id.toString())
    ),
  ];



  // Fetch only approved, public and work-confirmed recommendations
  const recommendations = candidateIds.length
    ? await Recommendation.find({
        candidate: { $in: candidateIds },
        status: "Approved",
        isPublic: true,
        workConfirmed: true,
      })
        .populate("company", "brandName legalName")
        .sort({ createdAt: -1 })
        .lean()
    : [];

  // Group recommendations by candidate ID
  const recommendationsByCandidate = new Map();

  for (const recommendation of recommendations) {
    const candidateId = recommendation.candidate.toString();

    if (!recommendationsByCandidate.has(candidateId)) {
      recommendationsByCandidate.set(candidateId, []);
    }

    recommendationsByCandidate.get(candidateId).push(recommendation);
  }

  // Attach public recommendations to each application
  const applicationsWithRecommendations = applications.map(
    (application) => {
      const candidateId = application.candidate?._id?.toString();

      return {
        ...application,
        candidateRecommendations:
          recommendationsByCandidate.get(candidateId) || [],
      };
    }
  );

  return {
    applications: applicationsWithRecommendations,
    pagination: {
      total,
      page: currentPage,
      limit: pageLimit,
      totalPages: Math.ceil(total / pageLimit),
    },
  };
};


// Update application status by the owning company
export const updateCompanyApplicationStatus = async (
  userId,
  applicationId,
  status
) => {
  validateObjectId(applicationId, "Invalid application ID.");

  const allowedStatuses = [
    "Pending",
    "Under Review",
    "On-Hold",
    "Shortlisted",
    "Rejected",
    "Hired",
  ];

  if (!allowedStatuses.includes(status)) {
    throw createError("Invalid application status.", 400);
  }

  const company = await Company.findOne({ user: userId });

  if (!company) {
    throw createError("Company profile not found.", 404);
  }

  const application = await Application.findOne({
    _id: applicationId,
    company: company._id,
  });

  if (!application) {
    throw createError("Application not found.", 404);
  }

  // Non-shortlist status changes do not consume quota.
  if (status !== "Shortlisted") {
    application.status = status;
    application.statusUpdatedAt = new Date();

    await application.save();

    return application;
  }

  // Already consumed: changing back to Shortlisted costs nothing.
  if (application.shortlistQuotaConsumed) {
    application.status = status;
    application.statusUpdatedAt = new Date();

    await application.save();

    return application;
  }

  // Existing shortlisted applications are grandfathered in.
  if (application.status === "Shortlisted") {
    application.shortlistQuotaConsumed = true;
    application.statusUpdatedAt = new Date();

    await application.save();

    return application;
  }

  // Reserve one shortlist slot.
  const subscriptionId = await reserveCompanyShortlistSlot(userId);

  try {
    // Atomic update prevents concurrent requests from consuming twice.
    const updatedApplication = await Application.findOneAndUpdate(
      {
        _id: applicationId,
        company: company._id,
        status: { $ne: "Shortlisted" },
        shortlistQuotaConsumed: { $ne: true },
      },
      {
        $set: {
          status: "Shortlisted",
          shortlistQuotaConsumed: true,
          statusUpdatedAt: new Date(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedApplication) {
      const latestApplication = await Application.findOne({
        _id: applicationId,
        company: company._id,
      });

      // Another request already shortlisted this application.
      if (
        latestApplication?.status === "Shortlisted" &&
        latestApplication.shortlistQuotaConsumed
      ) {
                await releaseQuotaSafely(
          releaseCompanyShortlistSlot,
          subscriptionId,
          "Company Shortlist"
        );

        return latestApplication;
      }

      throw createError(
        "This application has already been updated. Please refresh and try again.",
        409
      );
    }

    return updatedApplication;
   } catch (error) {
    await releaseQuotaSafely(
      releaseCompanyShortlistSlot,
      subscriptionId,
      "Company Shortlist"
    );

    throw error;
  }
};
// Get all applications for admin
export const getAllApplications = async ({
  search = "",
  status = "All",
  sort = "Newest",
  page = 1,
  limit = 10,
} = {}) => {
  const currentPage = Math.max(1, Number(page) || 1);
  const pageLimit = Math.min(50, Math.max(1, Number(limit) || 10));

  const filter = {};

  const allowedStatuses = [
    "Pending",
    "Under Review",
    "On-Hold",
    "Shortlisted",
    "Rejected",
    "Hired",
  ];

  if (status !== "All") {
    if (!allowedStatuses.includes(status)) {
      throw createError("Invalid application status.", 400);
    }

    filter.status = status;
  }

  if (search.trim()) {
    const safeSearch = search.trim().replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const [matchingCandidates, matchingCompanies, matchingJobs] =
      await Promise.all([
        Candidate.find({
          $or: [
            { firstName: { $regex: safeSearch, $options: "i" } },
            { lastName: { $regex: safeSearch, $options: "i" } },
          ],
        }).distinct("_id"),

        Company.find({
          $or: [
            { brandName: { $regex: safeSearch, $options: "i" } },
            { legalName: { $regex: safeSearch, $options: "i" } },
          ],
        }).distinct("_id"),

        Job.find({
          title: { $regex: safeSearch, $options: "i" },
        }).distinct("_id"),
      ]);

    filter.$or = [
      { _id: mongoose.isValidObjectId(search.trim()) ? search.trim() : null },
      { candidate: { $in: matchingCandidates } },
      { company: { $in: matchingCompanies } },
      { job: { $in: matchingJobs } },
    ];
  }

  const sortOrder = sort === "Oldest" ? 1 : -1;

  const [applications, total, totalRecords] = await Promise.all([
    Application.find(filter)
      .populate({
        path: "candidate",
        select: "firstName lastName phone headline",
        populate: {
          path: "user",
          select: "email",
        },
      })
      .populate("company", "brandName legalName companyEmail")
      .populate("job", "title employmentType workMode")
      .sort({ createdAt: sortOrder })
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit)
      .lean(),

    Application.countDocuments(filter),
    Application.countDocuments(),
  ]);

  return {
    applications,
    pagination: {
      total,
      page: currentPage,
      limit: pageLimit,
      totalPages: Math.ceil(total / pageLimit),
    },
    totalRecords,
  };
};


// Update application feedback by the owning company
export const updateCompanyApplicationFeedback = async (
  userId,
  applicationId,
  message
) => {
  validateObjectId(applicationId, "Invalid application ID.");

  if (typeof message !== "string") {
    throw createError("Feedback message is required.", 400);
  }

  const trimmedMessage = message.trim();

  if (!trimmedMessage) {
    throw createError("Feedback message cannot be empty.", 400);
  }

  if (trimmedMessage.length > 2000) {
    throw createError(
      "Feedback cannot exceed 2000 characters.",
      400
    );
  }

  const company = await Company.findOne({ user: userId });

  if (!company) {
    throw createError("Company profile not found.", 404);
  }

  // Ensure this application belongs to the logged-in company
  const application = await Application.findOne({
    _id: applicationId,
    company: company._id,
  });

  if (!application) {
    throw createError("Application not found.", 404);
  }

  application.set("feedback.message", trimmedMessage);
  application.set("feedback.updatedAt", new Date());
  application.set("feedback.updatedBy", userId);

  await application.save();

  return application;
};
