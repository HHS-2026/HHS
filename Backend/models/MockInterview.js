import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const mockInterviewSchema = new Schema(
  {
    candidate: {
      type: Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
      immutable: true,
    },

    subscription: {
      type: Schema.Types.ObjectId,
      ref: "Subscription",
      default: null,
    },

    requestMessage: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    scheduledAt: {
      type: Date,
      default: null,
    },

    duration: {
      type: Number,
      min: 15,
      max: 240,
      default: 30,
    },

    interviewType: {
      type: String,
      enum: ["Online", "On-site"],
      default: null,
    },

    meetingLink: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    location: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    instructions: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Scheduled",
        "Accepted",
        "Declined",
        "Reschedule Requested",
        "Completed",
        "Cancelled",
        "Rejected",
      ],
      default: "Pending",
      index: true,
    },

    candidateResponse: {
      message: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: "",
      },
      requestedDate: {
        type: Date,
        default: null,
      },
      respondedAt: {
        type: Date,
        default: null,
      },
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

    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    feedback: {
      comment: {
        type: String,
        trim: true,
        maxlength: 3000,
        default: "",
      },
      rating: {
        type: Number,
        min: 1,
        max: 5,
        default: null,
      },
      submittedAt: {
        type: Date,
        default: null,
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

mockInterviewSchema.index({
  candidate: 1,
  createdAt: -1,
});

mockInterviewSchema.index({
  status: 1,
  createdAt: -1,
});

// Only one pending request per candidate
mockInterviewSchema.index(
  { candidate: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "Pending",
    },
  }
);

const MockInterview =
  models.MockInterview ||
  model("MockInterview", mockInterviewSchema);

export default MockInterview;