import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

export const PLAN_TYPES = ["Candidate", "Companies"];

const planSchema = new Schema(
  {
    type: {
      type: String,
      required: [true, "Plan type is required."],
      enum: {
        values: PLAN_TYPES,
        message: `Type must be one of: ${PLAN_TYPES.join(", ")}.`,
      },
    },
    title: {
      type: String,
      required: [true, "Plan title is required."],
      trim: true,
      minlength: [3, "Plan title must be at least 3 characters."],
      maxlength: [80, "Plan title cannot exceed 80 characters."],
    },
    detail: {
      type: String,
      required: [true, "Plan detail is required."],
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Plan creator is required."],
    },
  },
  {
    collection: "subscription",
    timestamps: true,
    versionKey: false,
  }
);

planSchema.index({ createdAt: -1, _id: -1 });
planSchema.index({ type: 1, createdAt: -1, _id: -1 });

const Plan = models.Plan || model("Plan", planSchema);

export default Plan;
