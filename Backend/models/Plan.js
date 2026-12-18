
import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

export const PLAN_TYPES = ["Candidate", "Companies"];

export const BILLING_INTERVALS = [
  "lifetime",
  "monthly",
  "two_months",
  "yearly",
];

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
    price: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      enum: ["USD"],
      default: "USD",
    },
    billingInterval: {
      type: String,
      enum: BILLING_INTERVALS,
      default: "lifetime",
    },

    features: {
      // Candidate limits
      mockInterviewLimit: {
        type: Number,
        min: 0,
        default: 0,
      },
      projectAssignmentLimit: {
        type: Number,
        min: 0,
        default: 0,
      },
      projectAssignmentWindowDays: {
        type: Number,
        min: 0,
        default: null,
      },
      internshipDurationDays: {
        type: Number,
        min: 0,
        default: 0,
      },
      dailyJobApplicationLimit: {
        type: Number,
        min: 0,
        default: null,
      },
      unlimitedDailyJobApplications: {
        type: Boolean,
        default: false,
      },
      weeklyCompetitionLimit: {
        type: Number,
        min: 0,
        default: 0,
      },

      // Company limits
      companyInterviewLimit: {
        type: Number,
        min: 0,
        default: 0,
      },
      jobDisplayLimit: {
        type: Number,
        min: 0,
        default: 0,
      },
      unlimitedJobDisplays: {
        type: Boolean,
        default: false,
      },
      candidateShortlistLimit: {
        type: Number,
        min: 0,
        default: 0,
      },
    },

    isActive: {
      type: Boolean,
      default: true,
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
