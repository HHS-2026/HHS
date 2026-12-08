import { PLAN_TYPES } from "../models/Plan.js";

export const validatePlanPayload = (body) => {
  const errors = [];

  const type = typeof body?.type === "string" ? body.type.trim() : "";
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const detail = typeof body?.detail === "string" ? body.detail.trim() : "";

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

  return {
    errors,
    data: { type, title, detail },
  };
};
