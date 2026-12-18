
import mongoose from "mongoose";

const { Schema } = mongoose;

const subscriptionFeaturesSchema = new Schema(
  {
    // Candidate limits
    mockInterviewLimit: {
      type: Number,
      default: 0,
      min: 0,
    },
    projectAssignmentLimit: {
      type: Number,
      default: 0,
      min: 0,
    },
    projectAssignmentWindowDays: {
      type: Number,
      default: null,
      min: 1,
    },
    internshipDurationDays: {
      type: Number,
      default: 0,
      min: 0,
    },
    dailyJobApplicationLimit: {
      type: Number,
      default: null,
      min: 0,
    },
    unlimitedDailyJobApplications: {
      type: Boolean,
      default: false,
    },
    weeklyCompetitionLimit: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Company limits
    companyInterviewLimit: {
      type: Number,
      default: 0,
      min: 0,
    },
    jobDisplayLimit: {
      type: Number,
      default: 0,
      min: 0,
    },
    unlimitedJobDisplays: {
      type: Boolean,
      default: false,
    },
    candidateShortlistLimit: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const subscriptionSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    plan: {
      type: Schema.Types.ObjectId,
      ref: "Plan",
      required: true,
    },

    payment: {
      type: Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },

    planSnapshot: {
      title: {
        type: String,
        required: true,
        trim: true,
      },
      type: {
        type: String,
        required: true,
        trim: true,
      },
      price: {
        type: Number,
        required: true,
        min: 0,
      },
      currency: {
        type: String,
        default: "USD",
        uppercase: true,
        trim: true,
      },
      billingInterval: {
        type: String,
        required: true,
        enum: ["lifetime", "monthly", "two_months", "yearly"],
      },
      features: {
        type: subscriptionFeaturesSchema,
        required: true,
      },
    },

    status: {
      type: String,
      enum: ["Active", "Expired", "Cancelled"],
      default: "Active",
      required: true,
      index: true,
    },

    startsAt: {
      type: Date,
      required: true,
    },

    expiresAt: {
      type: Date,
      default: null,
    },

    usage: {
      // Candidate usage
      mockInterviewsUsed: {
        type: Number,
        default: 0,
        min: 0,
      },
      projectsAssigned: {
        type: Number,
        default: 0,
        min: 0,
      },
      internshipStartedAt: {
        type: Date,
        default: null,
      },
      internshipEndsAt: {
        type: Date,
        default: null,
      },
      weeklyCompetitionCount: {
        type: Number,
        default: 0,
        min: 0,
      },
      competitionWeekStart: {
        type: Date,
        default: null,
      },
      dailyJobApplicationCount: {
        type: Number,
        default: 0,
        min: 0,
      },
      applicationDay: {
        type: String,
        default: null,
      },

      // Company usage
      companyInterviewsUsed: {
        type: Number,
        default: 0,
        min: 0,
      },
      jobDisplaysUsed: {
        type: Number,
        default: 0,
        min: 0,
      },
      candidateShortlistsUsed: {
        type: Number,
        default: 0,
        min: 0,
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "subscriptions",
  }
);

subscriptionSchema.index({ user: 1, status: 1 });
subscriptionSchema.index({ expiresAt: 1, status: 1 });
subscriptionSchema.index({ payment: 1 }, { sparse: true });

const Subscription = mongoose.model("Subscription", subscriptionSchema);

export default Subscription;
