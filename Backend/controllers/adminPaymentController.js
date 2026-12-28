import mongoose from "mongoose";

import Payment from "../models/Payment.js";
import Candidate from "../models/Candidate.js";
import Company from "../models/Company.js";
import Plan from "../models/Plan.js";
import User from "../models/User.js";
import Subscription from "../models/Subscription.js";

const normalizeStatus = (rawStatus) => {
  const s = String(rawStatus || "Pending").trim().toLowerCase();
  if (s === "approved") return "Approved";
  if (s === "rejected") return "Rejected";
  return "Pending";
};

const calculateSubscriptionExpiry = (startsAt, billingInterval) => {
  const expiry = new Date(startsAt);

  if (billingInterval === "lifetime") {
    return null;
  }

  const monthsToAdd = {
    monthly: 1,
    two_months: 2,
    yearly: 12,
  }[billingInterval];

  if (!monthsToAdd) {
    throw new Error("Invalid subscription billing interval.");
  }

  const originalDay = expiry.getUTCDate();

  expiry.setUTCDate(1);
  expiry.setUTCMonth(expiry.getUTCMonth() + monthsToAdd);

  const lastDay = new Date(
    Date.UTC(
      expiry.getUTCFullYear(),
      expiry.getUTCMonth() + 1,
      0
    )
  ).getUTCDate();

  expiry.setUTCDate(Math.min(originalDay, lastDay));

  return expiry;
};


const buildSubscriptionFeatures = (plan) => ({
  // Candidate features
  mockInterviewLimit: plan.features?.mockInterviewLimit ?? 0,
  projectAssignmentLimit: plan.features?.projectAssignmentLimit ?? 0,
projectAssignmentWindowDays:
  Number(plan.features?.projectAssignmentWindowDays) >= 1
    ? Number(plan.features.projectAssignmentWindowDays)
    : null,
  internshipDurationDays: plan.features?.internshipDurationDays ?? 0,
  jobApplicationLimit:
  plan.features?.jobApplicationLimit ?? null,
unlimitedJobApplications:
  plan.features?.unlimitedJobApplications ?? false,
  weeklyCompetitionLimit: plan.features?.weeklyCompetitionLimit ?? 0,

  // Company features
  companyInterviewLimit: plan.features?.companyInterviewLimit ?? 0,
  jobDisplayLimit: plan.features?.jobDisplayLimit ?? 0,
  unlimitedJobDisplays: plan.features?.unlimitedJobDisplays ?? false,
  candidateShortlistLimit:
    plan.features?.candidateShortlistLimit ?? 0,
});

const buildInitialSubscriptionUsage = () => ({
  // Candidate usage
  mockInterviewsUsed: 0,
  projectsAssigned: 0,
  internshipStartedAt: null,
  internshipEndsAt: null,
  weeklyCompetitionCount: 0,
  competitionWeekStart: null,
 jobApplicationsUsed: 0,

  // Company usage
  companyInterviewsUsed: 0,
  jobDisplaysUsed: 0,
  candidateShortlistsUsed: 0,
});

const getRemainingApplicationQuota = async (userId, now = new Date()) => {
  const previousSubscriptions = await Subscription.find({
    user: userId,
    status: "Active",
    "planSnapshot.type": "Candidate",
    startsAt: { $lte: now },
    $or: [
      { expiresAt: null },
      { expiresAt: { $gt: now } },
    ],
  })
    .select("planSnapshot.features usage.jobApplicationsUsed")
    .lean();

  return previousSubscriptions.reduce((total, subscription) => {
    const features = subscription.planSnapshot?.features || {};

    // Unlimited quota ka finite remaining amount calculate nahi ho sakta.
    if (features.unlimitedJobApplications === true) {
      return total;
    }

    const limit = Number(features.jobApplicationLimit) || 0;
    const used = Number(subscription.usage?.jobApplicationsUsed) || 0;

    return total + Math.max(0, limit - used);
  }, 0);
};

const getRemainingProjectQuota = async (userId, now = new Date()) => {
  const previousSubscriptions = await Subscription.find({
    user: userId,
    status: "Active",
    "planSnapshot.type": "Candidate",
    startsAt: { $lte: now },
    $or: [
      { expiresAt: null },
      { expiresAt: { $gt: now } },
    ],
  })
    .select(
      "planSnapshot.features.projectAssignmentLimit usage.projectsAssigned"
    )
    .lean();

  return previousSubscriptions.reduce((total, subscription) => {
    const features = subscription.planSnapshot?.features || {};

    const limit = Number(features.projectAssignmentLimit) || 0;
    const used = Number(subscription.usage?.projectsAssigned) || 0;

    return total + Math.max(0, limit - used);
  }, 0);
};

const getRemainingCompanyQuota = async (userId, now = new Date()) => {
  const previousSubscriptions = await Subscription.find({
    user: userId,
    status: "Active",
    "planSnapshot.type": "Companies",
    startsAt: { $lte: now },
    $or: [
      { expiresAt: null },
      { expiresAt: { $gt: now } },
    ],
  })
    .select(
      "planSnapshot.features usage.companyInterviewsUsed usage.jobDisplaysUsed usage.candidateShortlistsUsed"
    )
    .lean();

  return previousSubscriptions.reduce(
    (total, subscription) => {
      const features = subscription.planSnapshot?.features || {};
      const usage = subscription.usage || {};

      total.companyInterviewLimit += Math.max(
        0,
        (Number(features.companyInterviewLimit) || 0) -
          (Number(usage.companyInterviewsUsed) || 0)
      );

      // Unlimited job displays ka finite remaining quota calculate nahi hota.
      if (features.unlimitedJobDisplays !== true) {
        total.jobDisplayLimit += Math.max(
          0,
          (Number(features.jobDisplayLimit) || 0) -
            (Number(usage.jobDisplaysUsed) || 0)
        );
      }

      total.candidateShortlistLimit += Math.max(
        0,
        (Number(features.candidateShortlistLimit) || 0) -
          (Number(usage.candidateShortlistsUsed) || 0)
      );

      return total;
    },
    {
      companyInterviewLimit: 0,
      jobDisplayLimit: 0,
      candidateShortlistLimit: 0,
    }
  );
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
     url: payment.screenshot?.url || "",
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

    payment.status = nextStatus;
    payment.reviewedBy = req.user.id;
    payment.reviewedAt = new Date();
    await payment.save();

    // Sync active subscriptionPlan on User (supports both Candidate & Companies)
    // Activate subscription after payment approval
if (payment.user && nextStatus === "Approved") {
  const userDoc = await User.findById(payment.user)
    .select("role")
    .lean();
    if (
  !userDoc ||
  !["candidate", "company"].includes(userDoc.role) ||
  (payment.payerRole === "company" && userDoc.role !== "company") ||
  (payment.payerRole === "candidate" && userDoc.role !== "candidate")
) {
  throw new Error(
    "Payment payer role does not match the user's account type."
  );
}

  const isCompany =
    payment.payerRole === "company" || userDoc?.role === "company";

  const targetPlanType = isCompany ? "Companies" : "Candidate";

  let targetPlan = null;

  if (payment.plan) {
    targetPlan = await Plan.findById(payment.plan).lean();
  }

  if (!targetPlan && payment.planTitle) {
    const escapedTitle = payment.planTitle.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    targetPlan = await Plan.findOne({
      type: targetPlanType,
      title: { $regex: `^${escapedTitle}$`, $options: "i" },
    }).lean();
  }

  if (!targetPlan) {
    throw new Error("Selected subscription plan not found.");
  }

  if (targetPlan.type !== targetPlanType) {
    throw new Error("Selected plan does not match the user's account type.");
  }

  const startsAt = new Date();

  const expiresAt = calculateSubscriptionExpiry(
    startsAt,
    targetPlan.billingInterval
  );

  // Check whether this payment already has a subscription.
  let existingSubscription = await Subscription.findOne({
    payment: payment._id,
  });

  // Avoid resetting usage when the same payment is approved again.
  if (
    !existingSubscription ||
    existingSubscription.status !== "Active"
  ) {

    // Calculate unused application quota before expiring old subscriptions.
const carryForwardQuota = !isCompany
  ? await getRemainingApplicationQuota(payment.user, startsAt)
  : 0;

  const projectCarryForward = !isCompany
  ? await getRemainingProjectQuota(payment.user, startsAt)
  : 0;

const companyCarryForward = isCompany
  ? await getRemainingCompanyQuota(payment.user, startsAt)
  : null;
   

   
const features = buildSubscriptionFeatures(targetPlan);
// Add previous unused quota to the new Candidate subscription.
if (
  !isCompany &&
  features.unlimitedJobApplications !== true &&
  Number.isInteger(features.jobApplicationLimit)
) {
  features.jobApplicationLimit += carryForwardQuota;
}

// Add previous unused project quota to the new Candidate subscription.
if (
  !isCompany &&
  Number.isInteger(features.projectAssignmentLimit)
) {
  features.projectAssignmentLimit += projectCarryForward;
}

// Add previous unused quotas to the new Company subscription.
if (isCompany && companyCarryForward) {
  features.companyInterviewLimit +=
    companyCarryForward.companyInterviewLimit;

  if (
    features.unlimitedJobDisplays !== true &&
    Number.isInteger(features.jobDisplayLimit)
  ) {
    features.jobDisplayLimit +=
      companyCarryForward.jobDisplayLimit;
  }

  features.candidateShortlistLimit +=
    companyCarryForward.candidateShortlistLimit;
}

    const planSnapshot = {
      title: targetPlan.title,
      type: targetPlan.type,
      price: targetPlan.price,
      currency: targetPlan.currency,
      billingInterval: targetPlan.billingInterval,
      features,
    };

    if (existingSubscription) {
      existingSubscription.plan = targetPlan._id;
      existingSubscription.status = "Active";
      existingSubscription.startsAt = startsAt;
      existingSubscription.expiresAt = expiresAt;
      existingSubscription.planSnapshot = planSnapshot;

     
existingSubscription.usage = buildInitialSubscriptionUsage();


      await existingSubscription.save();
    } else {
     existingSubscription = await Subscription.create({
        user: payment.user,
        plan: targetPlan._id,
        payment: payment._id,
        planSnapshot,
        status: "Active",
        startsAt,
        expiresAt,
      });
    }

     await Subscription.updateMany(
  {
    user: payment.user,
    status: "Active",
    _id: { $ne: existingSubscription._id },
  },
  {
    $set: {
      status: "Expired",
    },
  }
);
  }

 

  // Keep User's assigned plan synchronized.
  await User.findByIdAndUpdate(payment.user, {
    $set: {
      subscriptionPlan: targetPlan._id,
      subscriptionAssignedAt: startsAt,
    },
  });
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

// POST /api/admin/payments/:id/activate-subscription
export const activateApprovedPaymentSubscription = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID.",
      });
    }

    const payment = await Payment.findById(id);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment proof record not found.",
      });
    }

    if (normalizeStatus(payment.status) !== "Approved") {
      return res.status(400).json({
        success: false,
        message: "Only approved payments can activate subscriptions.",
      });
    }

    if (!payment.user || !payment.plan) {
      return res.status(400).json({
        success: false,
        message: "Payment user or plan reference is missing.",
      });
    }

    const userDoc = await User.findById(payment.user)
      .select("role")
      .lean();


if (!userDoc || !["candidate", "company"].includes(userDoc.role)) {
  return res.status(400).json({
    success: false,
    message: "Invalid subscription account type.",
  });
}

const isCompany =
  userDoc.role === "company" || payment.payerRole === "company";

if (
  (isCompany && userDoc.role !== "company") ||
  (!isCompany && userDoc.role !== "candidate")
) {
  return res.status(400).json({
    success: false,
    message: "Payment payer role does not match the user's account type.",
  });
}

const targetPlanType = isCompany ? "Companies" : "Candidate";


    const targetPlan = await Plan.findById(payment.plan).lean();

   
if (!targetPlan || targetPlan.type !== targetPlanType) {
  return res.status(404).json({
    success: false,
    message: "Matching subscription plan not found.",
  });
}


   const jobLimit = targetPlan.features?.jobApplicationLimit;
const unlimited = targetPlan.features?.unlimitedJobApplications;

if (!isCompany) {
  if (
    unlimited !== true &&
    (!Number.isInteger(jobLimit) || jobLimit <= 0)
  ) {
    return res.status(400).json({
      success: false,
      message: "The plan's total job application limit is invalid.",
    });
  }
}


  

    let existingSubscription = await Subscription.findOne({
      payment: payment._id,
    });

    if (existingSubscription?.status === "Active") {
      return res.status(200).json({
        success: true,
        message: "Subscription is already active.",
        data: existingSubscription,
      });
    }

    const startsAt = new Date();
    const expiresAt = calculateSubscriptionExpiry(
      startsAt,
      targetPlan.billingInterval
    );

    // Calculate unused application quota before expiring old subscriptions.
const carryForwardQuota = !isCompany
  ? await getRemainingApplicationQuota(payment.user, startsAt)
  : 0;

  const projectCarryForward = !isCompany
  ? await getRemainingProjectQuota(payment.user, startsAt)
  : 0;

const companyCarryForward = isCompany
  ? await getRemainingCompanyQuota(payment.user, startsAt)
  : null;
 
const features = buildSubscriptionFeatures(targetPlan);
// Add previous unused quota to the new Candidate subscription.
if (
  !isCompany &&
  features.unlimitedJobApplications !== true &&
  Number.isInteger(features.jobApplicationLimit)
) {
  features.jobApplicationLimit += carryForwardQuota;
}

// Add previous unused project quota to the new Candidate subscription.
if (
  !isCompany &&
  Number.isInteger(features.projectAssignmentLimit)
) {
  features.projectAssignmentLimit += projectCarryForward;
}

// Add previous unused quotas to the new Company subscription.
if (isCompany && companyCarryForward) {
  features.companyInterviewLimit +=
    companyCarryForward.companyInterviewLimit;

  if (
    features.unlimitedJobDisplays !== true &&
    Number.isInteger(features.jobDisplayLimit)
  ) {
    features.jobDisplayLimit +=
      companyCarryForward.jobDisplayLimit;
  }

  features.candidateShortlistLimit +=
    companyCarryForward.candidateShortlistLimit;
}


    const planSnapshot = {
      title: targetPlan.title,
      type: targetPlan.type,
      price: targetPlan.price,
      currency: targetPlan.currency,
      billingInterval: targetPlan.billingInterval,
      features,
    };


    if (existingSubscription) {
      existingSubscription.plan = targetPlan._id;
      existingSubscription.status = "Active";
      existingSubscription.startsAt = startsAt;
      existingSubscription.expiresAt = expiresAt;
      existingSubscription.planSnapshot = planSnapshot;
     existingSubscription.usage = buildInitialSubscriptionUsage();

      await existingSubscription.save();
    } else {
      existingSubscription = await Subscription.create({
        user: payment.user,
        plan: targetPlan._id,
        payment: payment._id,
        planSnapshot,
        status: "Active",
        startsAt,
        expiresAt,
      });
    }

    await Subscription.updateMany(
  {
    user: payment.user,
    status: "Active",
    _id: { $ne: existingSubscription._id },
  },
  {
    $set: {
      status: "Expired",
    },
  }
);

    await User.findByIdAndUpdate(payment.user, {
      $set: {
        subscriptionPlan: targetPlan._id,
        subscriptionAssignedAt: startsAt,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Approved subscription activated successfully.",
      data: existingSubscription,
    });
  } catch (error) {
    next(error);
  }
};

