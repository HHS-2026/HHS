import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

export const PAYMENT_METHODS = ["Bank Transfer", "Easypaisa"];

const paymentSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    payerRole: {
      type: String,
      enum: ["candidate", "company"],
      default: "candidate",
    },
    candidate: {
      type: Schema.Types.ObjectId,
      ref: "Candidate",
      default: null,
    },
    company: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      default: null,
    },
    plan: {
      type: Schema.Types.ObjectId,
      ref: "Plan",
      default: null,
    },
    planTitle: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: [true, "Payment method is required."],
    },
    screenshot: {
      fileName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 255,
      },
      originalName: {
        type: String,
        trim: true,
        maxlength: 255,
        default: "",
      },
      mimeType: {
        type: String,
        enum: ["image/jpeg", "image/png", "image/webp"],
        required: true,
      },
      fileSize: {
        type: Number,
        min: 0,
        max: 5 * 1024 * 1024,
        default: 0,
      },
            publicId: {
        type: String,
        trim: true,
        default: "",
      },
      url: {
        type: String,
        trim: true,
        default: "",
      },
    },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
      set: (val) => {
        const normalized = String(val || "").trim().toLowerCase();
        if (normalized === "approved") return "Approved";
        if (normalized === "rejected") return "Rejected";
        if (normalized === "pending") return "Pending";
        return val;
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
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

paymentSchema.index({ user: 1, createdAt: -1, _id: -1 });

const Payment = models.Payment || model("Payment", paymentSchema);

export default Payment;
