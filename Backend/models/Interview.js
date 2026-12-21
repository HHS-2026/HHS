
import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const interviewSchema = new Schema(
  {
    // Application associated with this interview
    application: {
      type: Schema.Types.ObjectId,
      ref: "Application",
      required: true,
    },

    // Candidate being interviewed
    candidate: {
      type: Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
    },

    // Job associated with the interview
    job: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },

    // Company conducting the interview
    company: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },

    // Interview schedule
    scheduledAt: {
      type: Date,
      required: true,
    },

    duration: {
      type: Number,
      min: 15,
      max: 240,
      default: 30,
    },

    // Interview type
    interviewType: {
      type: String,
      enum: ["Online", "On-site"],
      required: true,
    },

    meetingLink: {
      type: String,
      trim: true,
      default: "",
    },

    location: {
      type: String,
      trim: true,
      default: "",
    },

    instructions: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    // Interview invitation status
    status: {
      type: String,
      enum: [
        "Scheduled",
        "Accepted",
        "Reschedule Requested",
        "Declined",
        "Completed",
        "Cancelled",
      ],
      default: "Scheduled",
    },

    // Candidate response
    candidateResponse: {
      message: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: "",
      },

      respondedAt: {
        type: Date,
        default: null,
      },
    },

    // Reschedule request details
    requestedDate: {
      type: Date,
      default: null,
    },

    // User who created the interview
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Interview listing indexes
interviewSchema.index({
  company: 1,
  scheduledAt: 1,
});

interviewSchema.index({
  candidate: 1,
  scheduledAt: -1,
});

interviewSchema.index({
  application: 1,
  createdAt: -1,
});
// Prevent multiple active interviews for the same application
interviewSchema.index(
  { application: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: {
        $in: ["Scheduled", "Accepted", "Reschedule Requested"],
      },
    },
  },
);

const Interview =
  models.Interview || model("Interview", interviewSchema);

export default Interview;
