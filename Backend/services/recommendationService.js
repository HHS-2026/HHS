
import mongoose from "mongoose";

import Recommendation from "../models/Recommendation.js";
import Application from "../models/Application.js";
import Candidate from "../models/Candidate.js";
import Company from "../models/Company.js";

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

// Company creates a professional recommendation
export const createCompanyRecommendation = async (
  userId,
  applicationId,
  message,
  relationship,
  workConfirmed
) => {
  validateObjectId(applicationId, "Invalid application ID.");

  if (typeof message !== "string" || message.trim().length < 30) {
    throw createError(
      "Recommendation must contain at least 30 characters.",
      400
    );
  }

  if (message.trim().length > 2000) {
    throw createError(
      "Recommendation cannot exceed 2000 characters.",
      400
    );
  }

  const allowedRelationships = [
    "Employer",
    "Direct Manager",
    "Team Lead",
    "Project Supervisor",
    "Colleague",
    "Other",
  ];

  if (!allowedRelationships.includes(relationship)) {
    throw createError("Invalid professional relationship.", 400);
  }

  if (workConfirmed !== true) {
    throw createError(
      "Company must confirm that the candidate actually worked with them.",
      400
    );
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

  if (application.status !== "Hired") {
    throw createError(
      "A recommendation can only be submitted for a hired candidate.",
      400
    );
  }

  const candidate = await Candidate.findById(application.candidate);

  if (!candidate) {
    throw createError("Candidate not found.", 404);
  }

  const existingRecommendation = await Recommendation.findOne({
    application: application._id,
  });

  if (existingRecommendation) {
    throw createError(
      "A recommendation already exists for this application.",
      409
    );
  }

  const recommendation = await Recommendation.create({
    candidate: candidate._id,
    company: company._id,
    application: application._id,
    message: message.trim(),
    relationship,
    workConfirmed: true,
    status: "Pending",
    isPublic: false,
  });

  return recommendation;
};

// Candidate views their recommendations
export const getCandidateRecommendations = async (userId) => {
  const candidate = await Candidate.findOne({ user: userId });

  if (!candidate) {
    throw createError("Candidate profile not found.", 404);
  }

  return Recommendation.find({
    candidate: candidate._id,
    status: { $ne: "Removed" },
  })
    .populate("company", "brandName legalName")
    .sort({ createdAt: -1 });
};

// Candidate views recommendations submitted by their company
export const getCompanyRecommendations = async (userId) => {
  const company = await Company.findOne({ user: userId });

  if (!company) {
    throw createError("Company profile not found.", 404);
  }

  return Recommendation.find({
    company: company._id,
  })
    .populate("candidate", "firstName lastName headline")
    .sort({ createdAt: -1 });
};

// Candidate approves or rejects a recommendation
export const respondToRecommendation = async (
  userId,
  recommendationId,
  decision
) => {
  validateObjectId(
    recommendationId,
    "Invalid recommendation ID."
  );

  if (!["Approved", "Rejected"].includes(decision)) {
    throw createError("Invalid recommendation decision.", 400);
  }

  const candidate = await Candidate.findOne({ user: userId });

  if (!candidate) {
    throw createError("Candidate profile not found.", 404);
  }

  const recommendation = await Recommendation.findOne({
    _id: recommendationId,
    candidate: candidate._id,
  });

  if (!recommendation) {
    throw createError("Recommendation not found.", 404);
  }

  if (recommendation.status !== "Pending") {
    throw createError(
      "Only pending recommendations can be approved or rejected.",
      400
    );
  }

  recommendation.status = decision;
  recommendation.isPublic = decision === "Approved";
  recommendation.candidateRespondedAt = new Date();
  recommendation.respondedBy = userId;

  await recommendation.save();

  return recommendation;
};

// Candidate hides or restores an approved recommendation
export const updateRecommendationVisibility = async (
  userId,
  recommendationId,
  isPublic
) => {
  validateObjectId(
    recommendationId,
    "Invalid recommendation ID."
  );

  if (typeof isPublic !== "boolean") {
    throw createError("Visibility value must be true or false.", 400);
  }

  const candidate = await Candidate.findOne({ user: userId });

  if (!candidate) {
    throw createError("Candidate profile not found.", 404);
  }

  const recommendation = await Recommendation.findOne({
    _id: recommendationId,
    candidate: candidate._id,
  });

  if (!recommendation) {
    throw createError("Recommendation not found.", 404);
  }

  if (!["Approved", "Hidden"].includes(recommendation.status)) {
    throw createError(
      "Only approved recommendations can change visibility.",
      400
    );
  }

  recommendation.status = isPublic ? "Approved" : "Hidden";
  recommendation.isPublic = isPublic;

  await recommendation.save();

  return recommendation;
};

// Candidate removes a recommendation
export const removeCandidateRecommendation = async (
  userId,
  recommendationId
) => {
  validateObjectId(
    recommendationId,
    "Invalid recommendation ID."
  );

  const candidate = await Candidate.findOne({ user: userId });

  if (!candidate) {
    throw createError("Candidate profile not found.", 404);
  }

  const recommendation = await Recommendation.findOne({
    _id: recommendationId,
    candidate: candidate._id,
  });

  if (!recommendation) {
    throw createError("Recommendation not found.", 404);
  }

  recommendation.status = "Removed";
  recommendation.isPublic = false;

  await recommendation.save();

  return recommendation;
};

// Public profile recommendations
export const getPublicCandidateRecommendations = async (
  candidateId
) => {
  validateObjectId(candidateId, "Invalid candidate ID.");

  return Recommendation.find({
    candidate: candidateId,
    status: "Approved",
    isPublic: true,
    workConfirmed: true,
  })
    .populate("company", "brandName legalName")
    .sort({ createdAt: -1 });
};
