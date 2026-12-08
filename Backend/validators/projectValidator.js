import { PROJECT_LEVELS, PROJECT_TYPES } from "../models/Project.js";

export const validateProjectPayload = (body) => {
  const errors = [];

  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description =
    typeof body?.description === "string" ? body.description.trim() : "";
  const hasInvalidFeaturesType =
    body?.features !== undefined &&
    body?.features !== null &&
    typeof body.features !== "string";
  const features =
    typeof body?.features === "string" ? body.features.trim() : "";
  const level = typeof body?.level === "string" ? body.level.trim() : "";
  const type = typeof body?.type === "string" ? body.type.trim() : "";

  if (!name) {
    errors.push("Project name is required.");
  } else if (name.length < 3) {
    errors.push("Project name must be at least 3 characters.");
  } else if (name.length > 50) {
    errors.push("Project name cannot exceed 50 characters.");
  }

  if (!description) {
    errors.push("Project description is required.");
  }

  if (hasInvalidFeaturesType) {
    errors.push("Project features must be a string.");
  }

  if (!PROJECT_LEVELS.includes(level)) {
    errors.push(`Level must be one of: ${PROJECT_LEVELS.join(", ")}.`);
  }

  if (!PROJECT_TYPES.includes(type)) {
    errors.push(`Type must be one of: ${PROJECT_TYPES.join(", ")}.`);
  }

  return {
    errors,
    data: { name, description, features, level, type },
  };
};
