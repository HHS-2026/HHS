
import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const companyInterviewRequestSchema = new Schema(
  {
    company: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    application: {
      type: Schema.Types.ObjectId,
      ref: "Application",
      required: true,
    },
    candidate: {
      type: Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
    },
    requestedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Processing", "Approved", "Rejected"],
      default: "Pending",
    },
    adminResponse: {
      message: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: "",
      },
      reviewedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      reviewedAt: {
        type: Date,
        default: null,
      },
    },
    interview: {
      type: Schema.Types.ObjectId,
      ref: "Interview",
      default: null,
    },
  },
  { timestamps: true },
);

companyInterviewRequestSchema.index(
  { application: 1 },
  { unique: true },
);

const CompanyInterviewRequest =
  models.CompanyInterviewRequest ||
  model("CompanyInterviewRequest", companyInterviewRequestSchema);

export default CompanyInterviewRequest;
