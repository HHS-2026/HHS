
import mongoose from "mongoose";

import Application from "../models/Application.js";
import Candidate from "../models/Candidate.js";
import Company from "../models/Company.js";
import Job from "../models/Job.js";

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
    throw createError("Please publish your candidate profile before applying.", 403);
  }

  const job = await Job.findById(jobId);

  if (!job) {
    throw createError("Job not found.", 404);
  }

  if (job.status !== "Published") {
    throw createError("You can only apply for published jobs.", 400);
  }

  if (
    job.applicationDeadline &&
    job.applicationDeadline <= new Date()
  ) {
    throw createError("The application deadline has passed.", 400);
  }

  try {
    return await Application.create({
      candidate: candidate._id,
      job: job._id,
      company: job.company,
      coverLetter: coverLetter.trim(),
    });
  } catch (error) {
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
      .limit(pageLimit),

    Application.countDocuments(filter),
  ]);

  return {
    applications,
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

  application.status = status;
  application.statusUpdatedAt = new Date();

  await application.save();

  return application;
};