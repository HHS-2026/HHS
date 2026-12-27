
import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const companyShortlistRequestSchema = new Schema(
  {
    company: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      immutable: true,
    },

    application: {
      type: Schema.Types.ObjectId,
      ref: "Application",
      required: true,
      immutable: true,
    },

    candidate: {
      type: Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
      immutable: true,
    },

    requestedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    status: {
      type: String,
      enum: ["Pending", "Processing", "Shortlisted", "Rejected"],
      default: "Pending",
    },

    adminResponse: {
      message: {
        type: String,
        trim: true,
        maxlength: 2000,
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

    quotaConsumed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent duplicate pending requests for the same application.
companyShortlistRequestSchema.index(
  { application: 1 },
  {
    unique: true,
  }
);

companyShortlistRequestSchema.index({
  status: 1,
  createdAt: -1,
});

companyShortlistRequestSchema.index({
  company: 1,
  createdAt: -1,
});

const CompanyShortlistRequest =
  models.CompanyShortlistRequest ||
  model("CompanyShortlistRequest", companyShortlistRequestSchema);

export default CompanyShortlistRequest;
