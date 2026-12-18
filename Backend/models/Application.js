
import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const applicationSchema = new Schema(
  {
    // Candidate who applied for the job
    candidate: {
      type: Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
      immutable: true,
    },

    // Job for which the candidate applied
    job: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      required: true,
      immutable: true,
    },

    // Company that owns the job
    company: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      immutable: true,
    },

    // Optional cover letter
    coverLetter: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: "",
    },

    // Application status
    status: {
      type: String,
      enum: [
        "Pending",
        "Under Review",
        "On-Hold",
        "Shortlisted",
        "Rejected",
        "Hired",
      ],
      default: "Pending",
    },

    // Date when the company last updated the status
    statusUpdatedAt: {
      type: Date,
      default: null,
    },
        // Tracks whether this application has consumed the company's shortlist quota
    shortlistQuotaConsumed: {
      type: Boolean,
      default: false,
    },

    // Feedback shared by the company with the candidate
    feedback: {
      message: {
        type: String,
        trim: true,
        maxlength: 2000,
        default: "",
      },

      updatedAt: {
        type: Date,
        default: null,
      },

      updatedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
    },

  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent the same candidate from applying twice to one job
applicationSchema.index(
  { candidate: 1, job: 1 },
  { unique: true }
);

// Company applications listing
applicationSchema.index({
  company: 1,
  createdAt: -1,
});

// Job applications listing
applicationSchema.index({
  job: 1,
  createdAt: -1,
});

// Admin status filtering and sorting
applicationSchema.index({
  status: 1,
  createdAt: -1,
});

const Application =
  models.Application || model("Application", applicationSchema);

export default Application;