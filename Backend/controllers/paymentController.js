import uploadToCloudinary from "../utils/uploadToCloudinary.js";
import cloudinary from "../config/cloudinary.js";
import mongoose from "mongoose";

import Payment, { PAYMENT_METHODS } from "../models/Payment.js";
import Candidate from "../models/Candidate.js";
import Company from "../models/Company.js";
import Plan from "../models/Plan.js";

const normalizePaymentStatus = (rawStatus) => {
  const normalized = String(rawStatus || "Pending")
    .trim()
    .toLowerCase();
  if (normalized === "approved") return "Approved";
  if (normalized === "rejected") return "Rejected";
  return "Pending";
};

const formatPayment = (payment) => ({
  _id: payment._id.toString(),
  planId: payment.plan?._id
    ? payment.plan._id.toString()
    : payment.plan
      ? payment.plan.toString()
      : null,
  planTitle: payment.planTitle || payment.plan?.title || "",
  paymentMethod: payment.paymentMethod,
  status: normalizePaymentStatus(payment.status),
  screenshot: {
    fileName: payment.screenshot?.fileName || "",
    originalName:
      payment.screenshot?.originalName || payment.screenshot?.fileName || "",
    mimeType: payment.screenshot?.mimeType || "",
    fileSize: payment.screenshot?.fileSize || 0,
    url:
      payment.screenshot?.url ||
      (payment.screenshot?.fileName
        ? `/payment-screenshots/${payment.screenshot.fileName}`
        : ""),
  },
  createdAt: payment.createdAt,
  updatedAt: payment.updatedAt,
});

const normalizePaymentMethod = (rawMethod) => {
  const value = typeof rawMethod === "string" ? rawMethod.trim() : "";
  if (/^bank\s*transfer$/i.test(value)) return "Bank Transfer";
  if (/^easypaisa$/i.test(value)) return "Easypaisa";
  return value;
};

// GET /api/candidates/payments
export const getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ user: req.user.id })
      .populate("plan", "title type")
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "Payments fetched successfully.",
      data: payments.map(formatPayment),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/candidates/payments
export const createMyPayment = async (req, res, next) => {
  let uploadedScreenshot = null;
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a payment proof.",
      });
    }

    const paymentMethod = normalizePaymentMethod(req.body?.paymentMethod);

    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message:
          "Please select a valid payment method (Bank Transfer or Easypaisa).",
      });
    }

    const isCompanyUser = req.user.role === "company";
    const expectedPlanType = isCompanyUser ? "Companies" : "Candidate";

    let matchedPlan = null;
    const rawPlanId =
      typeof req.body?.planId === "string" ? req.body.planId.trim() : "";

    if (rawPlanId && mongoose.isValidObjectId(rawPlanId)) {
      matchedPlan = await Plan.findOne({
        _id: rawPlanId,
        type: expectedPlanType,
      })
        .select("_id title")
        .lean();
    }

    const rawPlanTitle =
      typeof req.body?.planTitle === "string"
        ? req.body.planTitle.trim().slice(0, 120)
        : "";

    let candidateDoc = null;
    let companyDoc = null;

    if (isCompanyUser) {
      companyDoc = await Company.findOne({ user: req.user.id })
        .select("_id")
        .lean();
    } else {
      candidateDoc = await Candidate.findOne({ user: req.user.id })
        .select("_id")
        .lean();
    }

    uploadedScreenshot = await uploadToCloudinary(req.file, {
      folder: "hhs/payments/screenshots",
      resource_type: "image",
    });

    const payment = await Payment.create({
      user: req.user.id,
      payerRole: isCompanyUser ? "company" : "candidate",
      candidate: candidateDoc?._id || null,
      company: companyDoc?._id || null,
      plan: matchedPlan?._id || null,
      planTitle: matchedPlan?.title || rawPlanTitle,
      paymentMethod,
      screenshot: {
        fileName: uploadedScreenshot.public_id,
        publicId: uploadedScreenshot.public_id,
        url: uploadedScreenshot.secure_url,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        fileSize: req.file.size,
      },
      status: "Pending",
    });

    return res.status(201).json({
      success: true,
      message: "Payment proof uploaded and saved successfully.",
      data: formatPayment(payment.toObject()),
    });
  } catch (error) {
    if (uploadedScreenshot?.public_id) {
      await cloudinary.uploader
        .destroy(uploadedScreenshot.public_id, { resource_type: "image" })
        .catch((cleanupError) => {
          console.error("Cloudinary screenshot cleanup failed:", cleanupError);
        });
    }
    next(error);
  }
};

// DELETE /api/candidates/payments/:id
export const deleteMyPayment = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID.",
      });
    }

    const payment = await Payment.findOne({
      _id: id,
      user: req.user.id,
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found.",
      });
    }

    const currentStatus = normalizePaymentStatus(payment.status);

    if (currentStatus === "Approved") {
      return res.status(400).json({
        success: false,
        message: "Approved payment cannot be removed.",
      });
    }

    if (currentStatus !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending payment submissions can be removed.",
      });
    }

    const publicId = payment.screenshot?.publicId;
    const legacyFileName = payment.screenshot?.fileName;
    const isCloudinaryFile = Boolean(publicId);

    await payment.deleteOne();

    if (publicId) {
      try {
        await cloudinary.uploader.destroy(publicId, {
          resource_type: "image",
        });
      } catch (cleanupError) {
        console.error(
          "Cloudinary payment screenshot deletion failed:",
          cleanupError,
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: "Payment proof removed successfully.",
    });
  } catch (error) {
    next(error);
  }
};
