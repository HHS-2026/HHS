
import mongoose from "mongoose";

import Company from "../models/Company.js";
import Job from "../models/Job.js";
import Subscription from "../models/Subscription.js";

const allowedJobFields = [
  "title",
  "description",
  "responsibilities",
  "requirements",
  "location",
  "employmentType",
  "workMode",
  "experienceLevel",
  "salary",
  "requiredSkills",
  "applicationDeadline",
];

// Create consistent service errors
const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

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

// Find logged-in company's profile
const getCompanyByUserId = async (userId) => {
  const company = await Company.findOne({ user: userId });

  if (!company) {
    throw createError("Company profile not found.", 404);
  }

  return company;
};

const reserveCompanyJobDisplay = async (userId) => {
  const now = new Date();

  const subscription = await Subscription.findOneAndUpdate(
    {
      user: userId,
      status: "Active",
      "planSnapshot.type": "Companies",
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
            { "planSnapshot.features.unlimitedJobDisplays": true },
            {
              $expr: {
                $lt: [
                  { $ifNull: ["$usage.jobDisplaysUsed", 0] },
                  {
                    $ifNull: [
                      "$planSnapshot.features.jobDisplayLimit",
                      0,
                    ],
                  },
                ],
              },
            },
          ],
        },
      ],
    },
    {
      $inc: {
        "usage.jobDisplaysUsed": 1,
      },
    },
   {
  returnDocument: "after",
}
  );

  if (subscription) {
    return subscription;
  }

  const activeSubscription = await Subscription.findOne({
    user: userId,
    status: "Active",
    "planSnapshot.type": "Companies",
startsAt: { $lte: now },
    $or: [
      { expiresAt: null },
      { expiresAt: { $gt: now } },
    ],
  });

  if (!activeSubscription) {
    throw createError(
      "You need an active subscription to publish jobs.",
      403
    );
  }

  throw createError(
    "Your job publishing limit has been reached. Please upgrade your plan.",
    403
  );
};

const releaseCompanyJobDisplay = async (subscriptionId) => {
  await Subscription.updateOne(
    {
      _id: subscriptionId,
      "usage.jobDisplaysUsed": { $gt: 0 },
    },
    {
      $inc: {
        "usage.jobDisplaysUsed": -1,
      },
    }
  );
};

// Validate job ID
const validateJobId = (jobId) => {
  if (!mongoose.isValidObjectId(jobId)) {
    throw createError("Invalid job ID.", 400);
  }
};

// Find a job belonging to the logged-in company
const getCompanyJob = async (companyId, jobId) => {
  validateJobId(jobId);

  const job = await Job.findOne({
    _id: jobId,
    company: companyId,
  });

  if (!job) {
    throw createError("Job not found.", 404);
  }

  return job;
};

// Keep only permitted fields
const getCleanJobData = (jobData) => {
  const cleanData = {};

  for (const field of allowedJobFields) {
    if (jobData[field] !== undefined) {
      cleanData[field] = jobData[field];
    }
  }

  return cleanData;
};

// Validate salary range when both values are provided
const validateSalary = (salary) => {
  if (!salary || typeof salary !== "object") return;

  const { min, max } = salary;

  if (
    min !== null &&
    min !== undefined &&
    max !== null &&
    max !== undefined &&
    Number(min) > Number(max)
  ) {
    throw createError(
      "Minimum salary cannot be greater than maximum salary.",
      400
    );
  }
};

// Create a job
export const createCompanyJob = async (userId, jobData) => {
  const company = await getCompanyByUserId(userId);

  const status = jobData.status || "Draft";

  if (!["Draft", "Published"].includes(status)) {
    throw createError("Invalid job status.", 400);
  }

  if (
    status === "Published" &&
    company.verificationStatus !== "approved"
  ) {
    throw createError(
      "Your company must be approved before publishing jobs.",
      403
    );
  }

  const cleanData = getCleanJobData(jobData);

  validateSalary(cleanData.salary);

  const isPublishing = status === "Published";

const reservedSubscription = isPublishing
  ? await reserveCompanyJobDisplay(userId)
  : null;

  let job;

try {
  job = await Job.create({
    ...cleanData,
    company: company._id,
    status,
    publishedAt: isPublishing ? new Date() : null,
    lastPublishedAt: isPublishing ? new Date() : null,
  });
} catch (error) {
  if (reservedSubscription) {
    await releaseQuotaSafely(
      releaseCompanyJobDisplay,
      reservedSubscription._id,
      "Company Job Publishing"
    );
  }

  throw error;
}

return job;
};

// Get all jobs belonging to logged-in company
export const getCompanyJobs = async (userId) => {
  const company = await getCompanyByUserId(userId);

  return Job.find({ company: company._id })
    .sort({ createdAt: -1 });
};

// Update a company's job
export const updateCompanyJob = async (
  userId,
  jobId,
  jobData
) => {
  const company = await getCompanyByUserId(userId);

  const job = await getCompanyJob(company._id, jobId);

  if (job.status === "Closed") {
    throw createError("Closed jobs cannot be edited.", 400);
  }

  const cleanData = getCleanJobData(jobData);

  if (cleanData.salary !== undefined) {
    validateSalary(cleanData.salary);
  }

  for (const field of allowedJobFields) {
    if (cleanData[field] !== undefined) {
      job.set(field, cleanData[field]);
    }
  }

  await job.save();

  return job;
};

// Publish a draft job


export const publishCompanyJob = async (userId, jobId) => {
  const company = await getCompanyByUserId(userId);

  if (company.verificationStatus !== "approved") {
    throw createError(
      "Your company must be approved before publishing jobs.",
      403
    );
  }

  const job = await getCompanyJob(company._id, jobId);

  if (!["Draft", "Closed"].includes(job.status)) {
    throw createError(
      "Only draft or closed jobs can be published.",
      400
    );
  }

  const now = new Date();
  const twentyFourHours = 24 * 60 * 60 * 1000;

  const previousStatus = job.status;
  const lastPublishedAt = job.lastPublishedAt || job.publishedAt;

  const needsQuota =
    !lastPublishedAt ||
    now.getTime() - new Date(lastPublishedAt).getTime() >=
      twentyFourHours;

  const reservedSubscription = needsQuota
    ? await reserveCompanyJobDisplay(userId)
    : null;

  try {
    const publishedJob = await Job.findOneAndUpdate(
      {
        _id: job._id,
        company: company._id,
        status: previousStatus,
      },
      {
        $set: {
          status: "Published",
          publishedAt: now,
          lastPublishedAt: now,
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!publishedJob) {
      throw createError(
        "This job has already been updated. Please refresh and try again.",
        409
      );
    }

    return publishedJob;
   } catch (error) {
    if (reservedSubscription) {
      await releaseQuotaSafely(
        releaseCompanyJobDisplay,
        reservedSubscription._id,
        "Company Job Republishing"
      );
    }

    throw error;
  }
};



// Close a published job
export const closeCompanyJob = async (userId, jobId) => {
  const company = await getCompanyByUserId(userId);

  const job = await getCompanyJob(company._id, jobId);

  if (job.status !== "Published") {
    throw createError(
      "Only published jobs can be closed.",
      400
    );
  }

  job.status = "Closed";

  await job.save();

  return job;
};

// Get published jobs for candidates
export const getPublishedJobs = async ({
  page = 1,
  limit = 10,
  search = "",
  employmentType = "",
  workMode = "",
  location = "",
} = {}) => {
  const currentPage = Math.max(1, Number(page) || 1);
  const pageLimit = Math.min(50, Math.max(1, Number(limit) || 10));

  const filter = {
    status: "Published",
    $and: [
      {
        $or: [
          { applicationDeadline: null },
          { applicationDeadline: { $gt: new Date() } },
        ],
      },
    ],
  };

  const trimmedSearch = search.trim();
  const trimmedLocation = location.trim();

  const escapeRegex = (text) =>
    text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const toFlexibleRegex = (text) =>
    escapeRegex(text).replace(/[\s-]+/g, "[\\s-]*");

  const companyIds = await Company.find({
    verificationStatus: "approved",
  }).distinct("_id");

  filter.company = { $in: companyIds };

  if (trimmedSearch) {
    const flexibleSearch = toFlexibleRegex(trimmedSearch);

    const matchedCompanyIds = await Company.find({
      verificationStatus: "approved",
      $or: [
        { brandName: { $regex: trimmedSearch, $options: "i" } },
        { legalName: { $regex: trimmedSearch, $options: "i" } },
      ],
    }).distinct("_id");

    const searchConditions = [
      { title: { $regex: trimmedSearch, $options: "i" } },
      { description: { $regex: trimmedSearch, $options: "i" } },
      { requiredSkills: { $regex: trimmedSearch, $options: "i" } },
      { employmentType: { $regex: flexibleSearch, $options: "i" } },
      { workMode: { $regex: flexibleSearch, $options: "i" } },
    ];

    if (/^on[\s-]*site$/i.test(trimmedSearch)) {
      searchConditions.push({ workMode: "On-site" });
    } else if (/^full[\s-]*time$/i.test(trimmedSearch)) {
      searchConditions.push({ employmentType: "Full-time" });
    } else if (/^part[\s-]*time$/i.test(trimmedSearch)) {
      searchConditions.push({ employmentType: "Part-time" });
    }

    if (matchedCompanyIds.length > 0) {
      searchConditions.push({ company: { $in: matchedCompanyIds } });
    }

    filter.$and.push({ $or: searchConditions });
  }

  if (employmentType) {
    filter.employmentType = employmentType;
  }

  if (workMode) {
    filter.workMode = workMode;
  }

  if (trimmedLocation) {
    const flexibleLocation = toFlexibleRegex(trimmedLocation);
    const locationConditions = [
      { "location.city": { $regex: trimmedLocation, $options: "i" } },
      { "location.country": { $regex: trimmedLocation, $options: "i" } },
    ];

    if (/^on[\s-]*site$/i.test(trimmedLocation)) {
      locationConditions.push({ workMode: "On-site" });
    } else if (/remote|hybrid/i.test(trimmedLocation)) {
      locationConditions.push({
        workMode: { $regex: flexibleLocation, $options: "i" },
      });
    }

    if (/^full[\s-]*time$/i.test(trimmedLocation)) {
      locationConditions.push({ employmentType: "Full-time" });
    } else if (/^part[\s-]*time$/i.test(trimmedLocation)) {
      locationConditions.push({ employmentType: "Part-time" });
    } else if (/contract|internship|freelance/i.test(trimmedLocation)) {
      locationConditions.push({
        employmentType: { $regex: flexibleLocation, $options: "i" },
      });
    }

    filter.$and.push({ $or: locationConditions });
  }

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate("company", "brandName legalName location")
      .sort({ publishedAt: -1 })
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit)
      .lean(),

    Job.countDocuments(filter),
  ]);

  return {
    jobs,
    pagination: {
      total,
      page: currentPage,
      limit: pageLimit,
      totalPages: Math.ceil(total / pageLimit),
    },
  };
};

// Get one published job's details
export const getPublishedJobById = async (jobId) => {
  if (!mongoose.isValidObjectId(jobId)) {
    throw createError("Invalid job ID.", 400);
  }

  const job = await Job.findOne({
    _id: jobId,
    status: "Published",
    $or: [
      { applicationDeadline: null },
      { applicationDeadline: { $gt: new Date() } },
    ],
  })
    .populate("company", "brandName legalName location website")
    .lean();

  if (!job || !job.company || job.company.verificationStatus !== "approved") {
    throw createError("Job not found or no longer available.", 404);
  }

  return job;
};
