import mongoose from "mongoose";

import Payment from "../models/Payment.js";
import Candidate from "../models/Candidate.js";
import Company from "../models/Company.js";
import Plan from "../models/Plan.js";
import User from "../models/User.js";

const normalizeStatus = (rawStatus) => {
  const s = String(rawStatus || "Pending").trim().toLowerCase();
  if (s === "approved") return "Approved";
  if (s === "rejected") return "Rejected";
  return "Pending";
};

const formatAdminPayment = (
  payment,
  fallbackCandidate = null,
  fallbackCompany = null
) => {
  const isCompany =
    payment.payerRole === "company" || payment.user?.role === "company";

  const cand = payment.candidate || fallbackCandidate || null;
  const comp = payment.company || fallbackCompany || null;

  const firstName = cand?.firstName || "";
  const lastName = cand?.lastName || "";
  const candFullName = `${firstName} ${lastName}`.trim();
  const compName = comp?.brandName || comp?.legalName || "";

  return {
    _id: payment._id.toString(),
    payerRole: isCompany ? "company" : "candidate",
    user: payment.user
      ? {
          _id: payment.user._id?.toString?.() || payment.user.toString(),
          email: payment.user.email || "",
          role: payment.user.role || (isCompany ? "company" : "candidate"),
          accountStatus: payment.user.accountStatus || "active",
        }
      : null,
    candidate: cand
      ? {
          _id: cand._id?.toString?.() || "",
          fullName: candFullName || "Candidate",
          phone: cand.phone || "",
          contactEmail: cand.contactEmail || "",
        }
      : null,
    company: comp
      ? {
          _id: comp._id?.toString?.() || "",
          name: compName || "Company",
          companyEmail: comp.companyEmail || "",
          businessPhone: comp.businessPhone || "",
        }
      : null,
    planId: payment.plan?._id
      ? payment.plan._id.toString()
      : payment.plan
        ? payment.plan.toString()
        : null,
    planTitle: payment.planTitle || payment.plan?.title || "Not specified",
    paymentMethod: payment.paymentMethod || "Bank Transfer",
    status: normalizeStatus(payment.status),
    screenshot: {
      fileName: payment.screenshot?.fileName || "",
      originalName:
        payment.screenshot?.originalName ||
        payment.screenshot?.fileName ||
        "Payment Proof",
      mimeType: payment.screenshot?.mimeType || "",
      fileSize: payment.screenshot?.fileSize || 0,
      url: payment.screenshot?.fileName
        ? `/payment-screenshots/${payment.screenshot.fileName}`
        : "",
    },
    reviewedAt: payment.reviewedAt || null,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
};

// GET /api/admin/payments
export const getAllAdminPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({})
      .populate("user", "email role accountStatus subscriptionPlan")
      .populate("candidate", "firstName lastName phone contactEmail")
      .populate("company", "legalName brandName companyEmail businessPhone")
      .populate("plan", "title type")
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    const missingCandidateUserIds = [];
    const missingCompanyUserIds = [];

    for (const p of payments) {
      if (!p.user?._id) continue;
      const isComp = p.payerRole === "company" || p.user.role === "company";
      if (isComp && !p.company) {
        missingCompanyUserIds.push(p.user._id);
      } else if (!isComp && !p.candidate) {
        missingCandidateUserIds.push(p.user._id);
      }
    }

    const candidateByUserId = new Map();
    const companyByUserId = new Map();

    await Promise.all([
      missingCandidateUserIds.length > 0
        ? Candidate.find({ user: { $in: missingCandidateUserIds } })
            .select("user firstName lastName phone contactEmail")
            .lean()
            .then((list) => {
              for (const c of list) {
                if (c.user) candidateByUserId.set(c.user.toString(), c);
              }
            })
        : Promise.resolve(),
      missingCompanyUserIds.length > 0
        ? Company.find({ user: { $in: missingCompanyUserIds } })
            .select("user legalName brandName companyEmail businessPhone")
            .lean()
            .then((list) => {
              for (const c of list) {
                if (c.user) companyByUserId.set(c.user.toString(), c);
              }
            })
        : Promise.resolve(),
    ]);

    const formatted = payments.map((p) => {
      const userId = p.user?._id?.toString?.() || "";
      return formatAdminPayment(
        p,
        candidateByUserId.get(userId) || null,
        companyByUserId.get(userId) || null
      );
    });

    const stats = {
      total: formatted.length,
      pending: formatted.filter((p) => p.status === "Pending").length,
      approved: formatted.filter((p) => p.status === "Approved").length,
      rejected: formatted.filter((p) => p.status === "Rejected").length,
    };

    return res.status(200).json({
      success: true,
      message: "Payment proofs fetched successfully.",
      data: formatted,
      stats,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/payments/:id/status
export const updateAdminPaymentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const rawDecision = String(req.body?.status || "").trim().toLowerCase();

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID.",
      });
    }

    if (!["approved", "rejected"].includes(rawDecision)) {
      return res.status(400).json({
        success: false,
        message: "Status must be 'Approved' or 'Rejected'.",
      });
    }

    const nextStatus = rawDecision === "approved" ? "Approved" : "Rejected";

    const payment = await Payment.findById(id);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment proof record not found.",
      });
    }

    const previousStatus = normalizeStatus(payment.status);
    payment.status = nextStatus;
    payment.reviewedBy = req.user.id;
    payment.reviewedAt = new Date();
    await payment.save();

    // Sync active subscriptionPlan on User (supports both Candidate & Companies)
    if (payment.user) {
      const userDoc = await User.findById(payment.user).select("role").lean();
      const isCompany =
        payment.payerRole === "company" || userDoc?.role === "company";
      const targetPlanType = isCompany ? "Companies" : "Candidate";

      if (nextStatus === "Approved") {
        let targetPlan = null;

        if (payment.plan) {
          targetPlan = await Plan.findById(payment.plan).select("_id").lean();
        }

        if (!targetPlan && payment.planTitle) {
          const escapedTitle = payment.planTitle.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
          );
          targetPlan = await Plan.findOne({
            type: targetPlanType,
            title: { $regex: `^${escapedTitle}$`, $options: "i" },
          })
            .select("_id")
            .lean();
        }

        if (targetPlan?._id) {
          await User.findByIdAndUpdate(payment.user, {
            $set: {
              subscriptionPlan: targetPlan._id,
              subscriptionAssignedAt: new Date(),
            },
          });
        }
      } else if (previousStatus === "Approved" && nextStatus === "Rejected") {
        const otherApproved = await Payment.findOne({
          _id: { $ne: payment._id },
          user: payment.user,
          status: { $in: ["Approved", "approved"] },
        })
          .sort({ reviewedAt: -1, createdAt: -1 })
          .lean();

        let fallbackPlan = null;

        if (otherApproved?.plan) {
          fallbackPlan = await Plan.findById(otherApproved.plan)
            .select("_id")
            .lean();
        }

        if (!fallbackPlan) {
          fallbackPlan = await Plan.findOne({
            type: targetPlanType,
            title: { $regex: /\bfree\b/i },
          })
            .sort({ createdAt: -1 })
            .select("_id")
            .lean();
        }

        await User.findByIdAndUpdate(payment.user, {
          $set: {
            subscriptionPlan: fallbackPlan?._id || null,
            subscriptionAssignedAt: fallbackPlan?._id ? new Date() : null,
          },
        });
      }
    }

    const populated = await Payment.findById(payment._id)
      .populate("user", "email role accountStatus subscriptionPlan")
      .populate("candidate", "firstName lastName phone contactEmail")
      .populate("company", "legalName brandName companyEmail businessPhone")
      .populate("plan", "title type")
      .lean();

    let fallbackCandidate = null;
    let fallbackCompany = null;

    if (populated?.user?._id) {
      const isComp =
        populated.payerRole === "company" || populated.user.role === "company";
      if (isComp && !populated.company) {
        fallbackCompany = await Company.findOne({ user: populated.user._id })
          .select("user legalName brandName companyEmail businessPhone")
          .lean();
      } else if (!isComp && !populated.candidate) {
        fallbackCandidate = await Candidate.findOne({ user: populated.user._id })
          .select("user firstName lastName phone contactEmail")
          .lean();
      }
    }

    return res.status(200).json({
      success: true,
      message: `Payment proof ${nextStatus.toLowerCase()} successfully.`,
      data: formatAdminPayment(populated, fallbackCandidate, fallbackCompany),
    });
  } catch (error) {
    next(error);
  }
};
