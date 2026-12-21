
import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const internshipRequestSchema = new Schema(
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

    requestedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["Pending", "Processing", "Approved", "Rejected"],
      default: "Pending",
      required: true,
      index: true,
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

    internship: {
      type: Schema.Types.ObjectId,
      ref: "Internship",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "internshipRequests",
  }
);

// One request record per candidate per subscription.
// Rejected requests can be submitted again using the same record.
internshipRequestSchema.index(
  { candidate: 1, subscription: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["Pending", "Processing"] },
    },
  },
);

internshipRequestSchema.index({
  status: 1,
  createdAt: -1,
});

const InternshipRequest =
  models.InternshipRequest ||
  model("InternshipRequest", internshipRequestSchema);

export default InternshipRequest;
