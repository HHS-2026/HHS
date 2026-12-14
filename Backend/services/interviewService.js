
import mongoose from "mongoose";

import Interview from "../models/Interview.js";
import Application from "../models/Application.js";
import Company from "../models/Company.js";
import Candidate from "../models/Candidate.js";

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

const validateFutureDate = (value, message) => {
  const date = new Date(value);

  if (!value || Number.isNaN(date.getTime()) || date <= new Date()) {
    throw createError(message, 400);
  }

  return date;
};

// Company schedules an interview
export const scheduleInterview = async (
  userId,
  applicationId,
  data
) => {
  validateObjectId(applicationId, "Invalid application ID.");

  const company = await Company.findOne({ user: userId });

  if (!company) {
    throw createError("Company profile not found.", 404);
  }

  // Verify application ownership
  const application = await Application.findOne({
    _id: applicationId,
    company: company._id,
  });

  if (!application) {
    throw createError("Application not found.", 404);
  }

  const scheduledAt = validateFutureDate(
    data.scheduledAt,
    "Please provide a valid future interview date."
  );

  const duration = Number(data.duration || 30);

  if (!Number.isInteger(duration) || duration < 15 || duration > 240) {
    throw createError(
      "Interview duration must be between 15 and 240 minutes.",
      400
    );
  }

  const { interviewType, meetingLink, location, instructions } = data;

  if (!["Online", "On-site"].includes(interviewType)) {
    throw createError("Invalid interview type.", 400);
  }

  let safeMeetingLink = "";
  let safeLocation = "";

  if (interviewType === "Online") {
    try {
      const url = new URL(meetingLink);

      if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Invalid protocol");
      }

      safeMeetingLink = url.href;
    } catch {
      throw createError(
        "A valid online meeting link is required.",
        400
      );
    }
  }

  if (interviewType === "On-site") {
    if (typeof location !== "string" || !location.trim()) {
      throw createError(
        "Interview location is required for on-site interviews.",
        400
      );
    }

    safeLocation = location.trim();
  }

  if (
    typeof instructions !== "string" ||
    instructions.length > 2000
  ) {
    throw createError("Invalid interview instructions.", 400);
  }

  const interview = await Interview.create({
    application: application._id,
    candidate: application.candidate,
    job: application.job,
    company: company._id,
    scheduledAt,
    duration,
    interviewType,
    meetingLink: safeMeetingLink,
    location: safeLocation,
    instructions: instructions.trim(),
    createdBy: userId,
  });

  return interview;
};

// Company views its interviews
export const getCompanyInterviews = async (userId) => {
  const company = await Company.findOne({ user: userId });

  if (!company) {
    throw createError("Company profile not found.", 404);
  }

  return Interview.find({ company: company._id })
    .populate("candidate", "firstName lastName phone photo")
    .populate("job", "title employmentType workMode")
    .populate("application", "status")
    .sort({ scheduledAt: 1 });
};

// Candidate views received interview invitations
export const getCandidateInterviews = async (userId) => {
  const candidate = await Candidate.findOne({ user: userId });

  if (!candidate) {
    throw createError("Candidate profile not found.", 404);
  }

  return Interview.find({ candidate: candidate._id })
    .populate("company", "brandName legalName")
    .populate("job", "title employmentType workMode")
    .populate("application", "status")
    .sort({ scheduledAt: 1 });
};

// Candidate responds to an interview invitation
export const respondToInterview = async (
  userId,
  interviewId,
  data
) => {
  validateObjectId(interviewId, "Invalid interview ID.");

  const candidate = await Candidate.findOne({ user: userId });

  if (!candidate) {
    throw createError("Candidate profile not found.", 404);
  }

  const interview = await Interview.findOne({
    _id: interviewId,
    candidate: candidate._id,
  });

  if (!interview) {
    throw createError("Interview not found.", 404);
  }

  if (interview.status !== "Scheduled") {
    throw createError(
      "This interview invitation can no longer be responded to.",
      400
    );
  }

  const { action, message, requestedDate } = data;

  if (typeof message !== "string" || message.length > 1000) {
    throw createError("Invalid response message.", 400);
  }

  if (action === "Accept") {
    interview.status = "Accepted";
    interview.candidateResponse.message = message.trim();
    interview.candidateResponse.respondedAt = new Date();
  } else if (action === "Decline") {
    interview.status = "Declined";
    interview.candidateResponse.message = message.trim();
    interview.candidateResponse.respondedAt = new Date();
  } else if (action === "Request Reschedule") {
    interview.requestedDate = validateFutureDate(
      requestedDate,
      "Please provide a valid requested interview date."
    );

    interview.status = "Reschedule Requested";
    interview.candidateResponse.message = message.trim();
    interview.candidateResponse.respondedAt = new Date();
  } else {
    throw createError("Invalid interview response action.", 400);
  }

  await interview.save();

  return interview;
};

// Company handles reschedule requests, cancellation and completion
export const updateCompanyInterview = async (
  userId,
  interviewId,
  data
) => {
  validateObjectId(interviewId, "Invalid interview ID.");

  const company = await Company.findOne({ user: userId });

  if (!company) {
    throw createError("Company profile not found.", 404);
  }

  const interview = await Interview.findOne({
    _id: interviewId,
    company: company._id,
  });

  if (!interview) {
    throw createError("Interview not found.", 404);
  }

  const { action, scheduledAt } = data;

  if (action === "Approve Reschedule") {
    if (
      interview.status !== "Reschedule Requested" ||
      !interview.requestedDate
    ) {
      throw createError("No reschedule request is pending.", 400);
    }

    interview.scheduledAt = interview.requestedDate;
    interview.requestedDate = null;
    interview.status = "Scheduled";
    interview.candidateResponse.message = "";
    interview.candidateResponse.respondedAt = null;
  } else if (action === "Set New Date") {
    if (
      !["Scheduled", "Accepted", "Reschedule Requested"].includes(
        interview.status
      )
    ) {
      throw createError("This interview cannot be rescheduled.", 400);
    }

    interview.scheduledAt = validateFutureDate(
      scheduledAt,
      "Please provide a valid future interview date."
    );

    interview.requestedDate = null;
    interview.status = "Scheduled";
    interview.candidateResponse.message = "";
    interview.candidateResponse.respondedAt = null;
  } else if (action === "Cancel") {
    if (["Completed", "Cancelled"].includes(interview.status)) {
      throw createError("This interview cannot be cancelled.", 400);
    }

    interview.status = "Cancelled";
    interview.requestedDate = null;
  } else if (action === "Complete") {
    if (interview.status === "Cancelled") {
      throw createError("Cancelled interviews cannot be completed.", 400);
    }

    interview.status = "Completed";
    interview.requestedDate = null;
  } else {
    throw createError("Invalid interview update action.", 400);
  }

  await interview.save();

  return interview;
};
