
import mongoose from "mongoose";

const recommendationSchema = new mongoose.Schema(
  {
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
      index: true,
    },

    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },

    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 30,
      maxlength: 2000,
    },

    relationship: {
      type: String,
      required: true,
      enum: [
        "Employer",
        "Direct Manager",
        "Team Lead",
        "Project Supervisor",
        "Colleague",
        "Other",
      ],
    },

    workConfirmed: {
  type: Boolean,
  required: true,
  default: false,
},

    status: {
      type: String,
      enum: [
        "Pending",
        "Approved",
        "Rejected",
        "Hidden",
        "Removed",
      ],
      default: "Pending",
      index: true,
    },

    candidateRespondedAt: {
      type: Date,
      default: null,
    },

    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    isPublic: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent duplicate recommendations for the same application.
recommendationSchema.index(
  { application: 1 },
  { unique: true }
);

// Useful for retrieving a candidate's recommendations.
recommendationSchema.index({
  candidate: 1,
  status: 1,
  isPublic: 1,
});

const Recommendation = mongoose.model(
  "Recommendation",
  recommendationSchema
);

export default Recommendation;
