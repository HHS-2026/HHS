
import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const internshipSchema = new Schema(
  {
    candidate: {
      type: Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
      index: true,
    },

    subscription: {
      type: Schema.Types.ObjectId,
      ref: "Subscription",
      required: true,
    },

    request: {
      type: Schema.Types.ObjectId,
      ref: "InternshipRequest",
      required: true,
      unique: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    department: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    durationDays: {
      type: Number,
      required: true,
      min: 1,
    },

    workMode: {
      type: String,
      enum: ["Remote", "On-site", "Hybrid"],
      required: true,
    },

    instructions: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: "",
    },

    assignedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["Upcoming", "Active", "Completed", "Cancelled"],
      default: "Upcoming",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "internships",
  }
);

internshipSchema.index({
  candidate: 1,
  status: 1,
  createdAt: -1,
});

const Internship =
  models.Internship || model("Internship", internshipSchema);

export default Internship;
