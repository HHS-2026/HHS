
import { PLAN_TYPES, BILLING_INTERVALS } from "../models/Plan.js";

export const validatePlanPayload = (body) => {
  const errors = [];

  const type = typeof body?.type === "string" ? body.type.trim() : "";
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const detail = typeof body?.detail === "string" ? body.detail.trim() : "";

  const price = Number(body?.price ?? 0);
  const currency = String(body?.currency || "USD").trim().toUpperCase();
  const billingInterval = String(
    body?.billingInterval || "lifetime"
  ).trim();

  const rawFeatures =
    body?.features &&
    typeof body.features === "object" &&
    !Array.isArray(body.features)
      ? body.features
      : {};

  const features = {
    // Candidate features
    mockInterviewLimit: Number(rawFeatures.mockInterviewLimit ?? 0),
    projectAssignmentLimit: Number(rawFeatures.projectAssignmentLimit ?? 0),

    projectAssignmentWindowDays:
      rawFeatures.projectAssignmentWindowDays == null
        ? null
        : Number(rawFeatures.projectAssignmentWindowDays),

    internshipDurationDays: Number(
      rawFeatures.internshipDurationDays ?? 0
    ),

    dailyJobApplicationLimit:
      rawFeatures.dailyJobApplicationLimit == null
        ? null
        : Number(rawFeatures.dailyJobApplicationLimit),

    unlimitedDailyJobApplications:
      rawFeatures.unlimitedDailyJobApplications === true,

    weeklyCompetitionLimit: Number(
      rawFeatures.weeklyCompetitionLimit ?? 0
    ),

    // Company features
    companyInterviewLimit: Number(
      rawFeatures.companyInterviewLimit ?? 0
    ),

    jobDisplayLimit: Number(rawFeatures.jobDisplayLimit ?? 0),

    unlimitedJobDisplays:
      rawFeatures.unlimitedJobDisplays === true,

    candidateShortlistLimit: Number(
      rawFeatures.candidateShortlistLimit ?? 0
    ),
  };

  const isActive = body?.isActive !== false;

  if (!PLAN_TYPES.includes(type)) {
    errors.push(`Type must be one of: ${PLAN_TYPES.join(", ")}.`);
  }

  if (!title) {
    errors.push("Plan title is required.");
  } else if (title.length < 3) {
    errors.push("Plan title must be at least 3 characters.");
  } else if (title.length > 80) {
    errors.push("Plan title cannot exceed 80 characters.");
  }

  if (!detail) {
    errors.push("Plan detail is required.");
  }

  if (!Number.isFinite(price) || price < 0) {
    errors.push("Plan price must be a valid non-negative number.");
  }

  if (currency !== "USD") {
    errors.push("Currency must be USD.");
  }

  if (!BILLING_INTERVALS.includes(billingInterval)) {
    errors.push("Invalid billing interval.");
  }

  for (const [key, value] of Object.entries(features)) {
    if (typeof value === "number" && value !== null) {
      if (!Number.isInteger(value) || value < 0) {
        errors.push(`${key} must be a valid non-negative integer.`);
      }
    }
  }

  if (
    features.unlimitedDailyJobApplications &&
    features.dailyJobApplicationLimit !== null
  ) {
    errors.push(
      "Unlimited daily applications must not have a numeric daily limit."
    );
  }

  if (
    features.unlimitedJobDisplays &&
    features.jobDisplayLimit !== 0
  ) {
    errors.push(
      "Unlimited job displays must have a job display limit of 0."
    );
  }

  return {
    errors,
    data: {
      type,
      title,
      detail,
      price,
      currency,
      billingInterval,
      features,
      isActive,
    },
  };
};
