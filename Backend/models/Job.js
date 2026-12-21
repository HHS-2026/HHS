
import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const jobSchema = new Schema(
  {
    // Company that owns this job
    company: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      immutable: true,
    },

    // Basic job information
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      required: function () {
        return this.status === "Published";
      },
    },

    description: {
      type: String,
      trim: true,
      maxlength: 10000,
      required: function () {
        return this.status === "Published";
      },
    },

    responsibilities: {
      type: [String],
      default: [],
    },

    requirements: {
      type: [String],
      default: [],
    },

    // Job location
    location: {
      country: {
        type: String,
        trim: true,
        default: "",
      },
      city: {
        type: String,
        trim: true,
        default: "",
      },
    },

    // Employment details
    employmentType: {
      type: String,
      enum: [
        "Full-time",
        "Part-time",
        "Contract",
        "Internship",
        "Freelance",
      ],
      required: function () {
        return this.status === "Published";
      },
    },

    workMode: {
      type: String,
      enum: ["On-site", "Remote", "Hybrid"],
      required: function () {
        return this.status === "Published";
      },
    },

    experienceLevel: {
      type: String,
      enum: [
        "Entry-level",
        "Junior",
        "Mid-level",
        "Senior",
        "Lead",
      ],
      default: "Entry-level",
    },

    // Salary information
   salary: {
  min: {
    type: Number,
    min: 0,
    default: null,
  },
  max: {
    type: Number,
    min: 0,
    default: null,
  },
  currency: {
    type: String,
    default: "PKR",
  },
  period: {
    type: String,
    enum: ["Monthly", "Yearly"],
    default: "Monthly",
  },
  isNegotiable: {
    type: Boolean,
    default: false,
  },
},

    // Required skills
    requiredSkills: {
      type: [String],
      default: [],
    },

    // Application deadline
    applicationDeadline: {
      type: Date,
      default: null,
      validate: {
        validator: function (value) {
          if (this.status !== "Published" || !value) {
            return true;
          }

          return value > new Date();
        },
        message: "Application deadline must be in the future.",
      },
    },

    // Job status
    status: {
      type: String,
      enum: ["Draft", "Published", "Closed"],
      default: "Draft",
    },

    publishedAt: {
      type: Date,
      default: null,
    },
    lastPublishedAt: {
  type: Date,
  default: null,
},
  },
  {
    timestamps: true,
  }
);

// Database indexes
jobSchema.index({ company: 1, createdAt: -1 });
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ status: 1, applicationDeadline: 1 });

const Job = models.Job || model("Job", jobSchema);

export default Job;
