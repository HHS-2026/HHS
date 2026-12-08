import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

export const PROJECT_LEVELS = ["Junior", "Intermediate", "Senior"];

export const PROJECT_TYPES = [
  "AI Engineer",
  "Backend",
  "Frontend",
  "Full Stack",
];

const projectSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Project name is required."],
      trim: true,
      minlength: [3, "Project name must be at least 3 characters."],
      maxlength: [50, "Project name cannot exceed 50 characters."],
    },
    description: {
      type: String,
      required: [true, "Project description is required."],
      trim: true,
    },
    features: {
      type: String,
      trim: true,
      default: "",
    },
    level: {
      type: String,
      required: [true, "Project level is required."],
      enum: {
        values: PROJECT_LEVELS,
        message: `Level must be one of: ${PROJECT_LEVELS.join(", ")}.`,
      },
    },
    type: {
      type: String,
      required: [true, "Project type is required."],
      enum: {
        values: PROJECT_TYPES,
        message: `Type must be one of: ${PROJECT_TYPES.join(", ")}.`,
      },
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Project creator is required."],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

projectSchema.index({ createdAt: -1, _id: -1 });
projectSchema.index({ level: 1, createdAt: -1, _id: -1 });
projectSchema.index({ type: 1, createdAt: -1, _id: -1 });
projectSchema.index({ level: 1, type: 1, createdAt: -1, _id: -1 });

const Project = models.Project || model("Project", projectSchema);

export default Project;
