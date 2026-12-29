
import mongoose from "mongoose";

import Company from "../models/Company.js";
import Recruiter from "../models/Recruiter.js";
import Candidate from "../models/Candidate.js";
import User from "../models/User.js";
import Job from "../models/Job.js";
import Project from "../models/Project.js";
import Application from "../models/Application.js";
import Subscription from "../models/Subscription.js";
import Notification from "../models/Notification.js";
// Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
// import { emitToUser } from "../socket/socketServer.js";
import CompanyShortlistRequest from "../models/CompanyShortlistRequest.js";

import {
  approveCompanyShortlistRequest,
  rejectCompanyShortlistRequest,
  shortlistCompanyShortlistRequest,
} from "../services/companyShortlistRequestService.js";

import {
  getCompanyInterviewRequests,
  approveCompanyInterviewRequest,
  rejectCompanyInterviewRequest,
} from "../services/companyInterviewRequestService.js";

// Remove internal storage keys before sending company data to frontend
const sanitizeCompany = (company) => {
  if (!company) return company;

  const data = company.toObject
    ? company.toObject()
    : { ...company };

  if (data.evidenceFile) {
    const { storageKey, ...safeFile } = data.evidenceFile;
    data.evidenceFile = safeFile;
  }

  if (data.applicantIdentityEvidence) {
    const { storageKey, ...safeFile } =
      data.applicantIdentityEvidence;

    data.applicantIdentityEvidence = safeFile;
  }

  return data;
};

// GET /api/admin/dashboard
export const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalCompanies,
      pendingCompanies,
      totalRecruiters,
      totalCandidates,
    ] = await Promise.all([
      Company.countDocuments(),

      Company.countDocuments({
        verificationStatus: {
          $in: ["pending", "under_review"],
        },
      }),

      Recruiter.countDocuments(),

      Candidate.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Admin dashboard statistics fetched successfully.",
      data: {
        totalCompanies,
        pendingCompanies,
        totalRecruiters,
        totalCandidates,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/companies
export const getAllCompanies = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const filter = {};

    const allowedStatuses = [
      "not_submitted",
      "pending",
      "under_review",
      "approved",
      "rejected",
    ];

    if (req.query.status) {
      if (!allowedStatuses.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid verification status.",
        });
      }

      filter.verificationStatus = req.query.status;
    }

    if (req.query.search?.trim()) {
      const search = req.query.search.trim();
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { legalName: { $regex: safeSearch, $options: "i" } },
        { brandName: { $regex: safeSearch, $options: "i" } },
        { companyEmail: { $regex: safeSearch, $options: "i" } },
        { registrationNumber: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const [companies, total] = await Promise.all([
      Company.find(filter)
        .populate("user", "email accountStatus")
        .sort({ submittedAt: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Company.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Companies fetched successfully.",
      data: companies.map(sanitizeCompany),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/companies/pending
export const getPendingCompanies = async (req, res, next) => {
  try {
    const companies = await Company.find({
      verificationStatus: {
        $in: ["pending", "under_review"],
      },
    })
      .populate("user", "email accountStatus")
      .sort({ submittedAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "Pending companies fetched successfully.",
      data: companies.map(sanitizeCompany),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/companies/:id
export const getCompanyById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid company ID.",
      });
    }

    const company = await Company.findById(id)
      .populate("user", "email accountStatus");

    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Company details fetched successfully.",
      data: sanitizeCompany(company),
    });
  } catch (error) {
    next(error);
  }
};


 // PATCH /api/admin/companies/:id/review
export const reviewCompany = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { verificationStatus, reviewNotes = "" } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid company ID.",
      });
    }

    if (!["approved", "rejected"].includes(verificationStatus)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved or rejected.",
      });
    }

    if (
      typeof reviewNotes !== "string" ||
      reviewNotes.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Review notes must be a string of up to 2000 characters.",
      });
    }

    const company = await Company.findById(id);

    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company not found.",
      });
    }

    // Only companies under review can be approved or rejected
    if (company.verificationStatus !== "under_review") {
      return res.status(409).json({
        success: false,
        message:
          "Start the company review before approving or rejecting.",
      });
    }

    company.verificationStatus = verificationStatus;
    company.reviewedAt = new Date();
    company.reviewedBy = req.user.id;
    company.reviewNotes = reviewNotes.trim();

    await company.save();

    return res.status(200).json({
      success: true,
      message: `Company ${verificationStatus} successfully.`,
      data: sanitizeCompany(company),
    });
  } catch (error) {
    next(error);
  }
};



// PATCH /api/admin/companies/:id/start-review
export const startCompanyReview = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid company ID.",
      });
    }

    const company = await Company.findOneAndUpdate(
      {
        _id: id,
        verificationStatus: "pending",
      },
      {
        $set: {
          verificationStatus: "under_review",
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!company) {
      const existingCompany = await Company.findById(id);

      if (!existingCompany) {
        return res.status(404).json({
          success: false,
          message: "Company not found.",
        });
      }

      return res.status(409).json({
        success: false,
        message: "This company is not in pending status.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Company review started successfully.",
      data: sanitizeCompany(company),
    });
  } catch (error) {
    next(error);
  }
};


// GET /api/admin/recruiters
export const getAllRecruiters = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

  const filter = {};

const allowedStatuses = [
  "not_submitted",
  "pending",
  "under_review",
  "approved",
  "rejected",
];
    if (req.query.status) {
      if (!allowedStatuses.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid recruiter verification status.",
        });
      }

      filter.verificationStatus = req.query.status;
    }

    if (req.query.search?.trim()) {
      const search = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const matchingCompanies = await Company.find({
        $or: [
          { legalName: { $regex: search, $options: "i" } },
          { brandName: { $regex: search, $options: "i" } },
        ],
      }).distinct("_id");

      filter.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { jobTitle: { $regex: search, $options: "i" } },
        { companyEmail: { $regex: search, $options: "i" } },
        { company: { $in: matchingCompanies } },
      ];
    }

    const [recruiters, total] = await Promise.all([
      Recruiter.find(filter)
        .populate("company", "legalName brandName")
        .select("-affiliationProof.storageKey -identityEvidence.storageKey")
        .sort({ submittedAt: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Recruiter.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Recruiters fetched successfully.",
      data: recruiters,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/recruiters/:id
export const getRecruiterById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid recruiter ID.",
      });
    }

    const recruiter = await Recruiter.findById(id)
      .populate("company", "legalName brandName companyEmail verificationStatus")
      .select("-affiliationProof.storageKey -identityEvidence.storageKey");

    if (!recruiter) {
      return res.status(404).json({
        success: false,
        message: "Recruiter not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Recruiter details fetched successfully.",
      data: recruiter,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/recruiters/:id/start-review
export const startRecruiterReview = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid recruiter ID.",
      });
    }

    const recruiter = await Recruiter.findOneAndUpdate(
      {
        _id: id,
        verificationStatus: "not_submitted",
      },
      {
        $set: {
          verificationStatus: "under_review",
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!recruiter) {
      const existingRecruiter = await Recruiter.findById(id);

      if (!existingRecruiter) {
        return res.status(404).json({
          success: false,
          message: "Recruiter not found.",
        });
      }

      return res.status(409).json({
        success: false,
        message: "Recruiter cannot be moved to review from its current status.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Recruiter review started successfully.",
      data: recruiter,
    });
  } catch (error) {
    next(error);
  }
};


// PATCH /api/admin/recruiters/:id/review
export const reviewRecruiter = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { verificationStatus, reviewNotes = "" } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid recruiter ID.",
      });
    }

    if (!["approved", "rejected"].includes(verificationStatus)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved or rejected.",
      });
    }

    if (
      typeof reviewNotes !== "string" ||
      reviewNotes.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Review notes must be a string of up to 2000 characters.",
      });
    }

    const recruiter = await Recruiter.findById(id);

    if (!recruiter) {
      return res.status(404).json({
        success: false,
        message: "Recruiter not found.",
      });
    }

   if (
  !["pending", "under_review"].includes(
    recruiter.verificationStatus
  )
) {
      return res.status(409).json({
        success: false,
        message: "Recruiter cannot be reviewed in its current status.",
      });
    }

    recruiter.verificationStatus = verificationStatus;
    recruiter.reviewedAt = new Date();
    recruiter.reviewedBy = req.user.id;
    recruiter.reviewNotes = reviewNotes.trim();

    await recruiter.save();

    return res.status(200).json({
      success: true,
      message: `Recruiter ${verificationStatus} successfully.`,
      data: recruiter,
    });
  } catch (error) {
    next(error);
  }
};


// Check whether a candidate profile has all required sections
const isCandidateProfileComplete = (candidate) => {
  return Boolean(
    candidate.firstName?.trim() &&
    candidate.lastName?.trim() &&
    candidate.phone?.trim() &&
    candidate.headline?.trim() &&
    candidate.bio?.trim() &&
    candidate.targetRole?.trim() &&
    candidate.location?.country?.trim() &&
    candidate.location?.city?.trim() &&
    candidate.skills?.length > 0 &&
    candidate.education?.length > 0 &&
    (
      candidate.links?.linkedIn?.trim() ||
      candidate.links?.portfolio?.trim()
    )
  );
};


// GET /api/admin/candidates
export const getAllCandidates = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const filter = {};

    if (req.query.search?.trim()) {
      const search = req.query.search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

    const matchingUsers = await User.find({
  email: { $regex: search, $options: "i" },
}).distinct("_id");

      filter.$or = [
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
        { targetRole: { $regex: search, $options: "i" } },
        { "location.city": { $regex: search, $options: "i" } },
        { "location.country": { $regex: search, $options: "i" } },
        { user: { $in: matchingUsers } },
      ];
    }

    const [candidates, total] = await Promise.all([
      Candidate.find(filter)
        .populate("user", "email accountStatus")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Candidate.countDocuments(filter),
    ]);

    const formattedCandidates = candidates.map((candidate) => ({
      ...candidate,
      fullName: `${candidate.firstName || ""} ${candidate.lastName || ""}`.trim(),
      email: candidate.user?.email || "",
      profileCompleteness: isCandidateProfileComplete(candidate)
        ? "complete"
        : "incomplete",
    }));

    return res.status(200).json({
      success: true,
      message: "Candidates fetched successfully.",
      data: formattedCandidates,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};


const getCandidatePlanMeta = (user) => {
  const plan = user?.subscriptionPlan || null;
  const isPaidPlan = Boolean(
    plan && typeof plan.title === "string" && !/\bfree\b/i.test(plan.title.trim())
  );

  return {
    subscriptionPlan: plan
      ? {
          id: plan._id?.toString(),
          type: plan.type,
          title: plan.title,
        }
      : null,
    isPaidPlan,
    maxAssignedProjects: isPaidPlan ? null : 1,
  };
};

const normalizeAssignedProjects = (candidate) => {
  const list = Array.isArray(candidate?.assignedProjects)
    ? candidate.assignedProjects.filter((item) => item?.project)
    : [];

  if (list.length > 0) {
    return list;
  }

  if (candidate?.assignedProject) {
    return [
      {
        project: candidate.assignedProject,
        assignedAt: candidate.assignedProjectAt || null,
        deadline: candidate.assignedProjectDeadline || null,
      },
    ];
  }

  return [];
};

// GET /api/admin/candidates/:id
export const getCandidateById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid candidate ID.",
      });
    }

    const candidate = await Candidate.findById(id)
      .populate({
        path: "user",
        select: "email accountStatus subscriptionPlan subscriptionAssignedAt",
        populate: {
          path: "subscriptionPlan",
          select: "type title",
        },
      })
      .populate("assignedProject", "name level type createdAt")
      .populate("assignedProjects.project", "name level type createdAt")
      .lean();

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate not found.",
      });
    }
 
    const planMeta = getCandidatePlanMeta(candidate.user);
    const assignedProjects = normalizeAssignedProjects(candidate);

    return res.status(200).json({
      success: true,
      message: "Candidate details fetched successfully.",
      data: {
        ...candidate,
        fullName: `${candidate.firstName || ""} ${candidate.lastName || ""}`.trim(),
        email: candidate.user?.email || "",
        profileCompleteness: isCandidateProfileComplete(candidate)
          ? "complete"
          : "incomplete",
        assignedProjects,
        ...planMeta,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/candidates/:id/assign-project

export const assignProjectToCandidate = async (req, res, next) => {
  let reservation = null;

  try {
    const { id } = req.params;
    const { projectId, deadline } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid candidate ID.",
      });
    }

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid project to assign.",
      });
    }

    if (!deadline) {
      return res.status(400).json({
        success: false,
        message: "Please provide a deadline date and time.",
      });
    }

    const parsedDeadline = new Date(deadline);

    if (
      Number.isNaN(parsedDeadline.getTime()) ||
      parsedDeadline <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Deadline must be a valid future date and time.",
      });
    }

    const [candidate, project] = await Promise.all([
      Candidate.findById(id)
        .select(
          "user assignedProject assignedProjectAt assignedProjectDeadline assignedProjects"
        )
        .lean(),
      Project.findById(projectId).lean(),
    ]);

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate not found.",
      });
    }

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Selected project not found.",
      });
    }

    const existingEntries = Array.isArray(candidate.assignedProjects)
      ? candidate.assignedProjects.filter((item) => item?.project)
      : [];

    const existingProjectIds = existingEntries.map((item) =>
      item.project.toString()
    );

    if (
      candidate.assignedProject &&
      !existingProjectIds.includes(candidate.assignedProject.toString())
    ) {
      existingEntries.unshift({
        project: candidate.assignedProject,
        assignedAt: candidate.assignedProjectAt || new Date(),
        deadline: candidate.assignedProjectDeadline || null,
      });
      existingProjectIds.unshift(candidate.assignedProject.toString());
    }

    if (existingProjectIds.includes(projectId.toString())) {
      return res.status(409).json({
        success: false,
        message: "This project is already assigned to this candidate.",
      });
    }

    // Find active candidate subscription
    const now = new Date();

    const subscription = await Subscription.findOne({
      user: candidate.user,
      status: "Active",
      "planSnapshot.type": "Candidate",
      startsAt: { $lte: now },
      $or: [
        { expiresAt: null },
        { expiresAt: { $gt: now } },
      ],
    })
      .sort({ startsAt: -1, createdAt: -1 })
      .select("_id startsAt planSnapshot.features")
      .lean();

    if (!subscription) {
      return res.status(403).json({
        success: false,
        message: "No active candidate subscription found.",
      });
    }

    const features = subscription.planSnapshot?.features || {};

    const projectLimit = Number(features.projectAssignmentLimit);

    if (!Number.isInteger(projectLimit) || projectLimit <= 0) {
      return res.status(403).json({
        success: false,
        message: "Your current plan does not allow project assignments.",
      });
    }

    
    // Atomically reserve one project assignment
    const reserved = await Subscription.findOneAndUpdate(
      {
        _id: subscription._id,
        status: "Active",
        startsAt: { $lte: now },
        $or: [
          { expiresAt: null },
          { expiresAt: { $gt: now } },
        ],
        $expr: {
          $lt: [
            { $ifNull: ["$usage.projectsAssigned", 0] },
            projectLimit,
          ],
        },
      },
      {
        $inc: {
          "usage.projectsAssigned": 1,
        },
      },
      {
        returnDocument: "after",
      }
    );

    if (!reserved) {
      return res.status(403).json({
        success: false,
        message: `You have reached your project assignment limit (${projectLimit}).`,
      });
    }

    reservation = subscription._id;

    const nextAssignedProjects = [
      ...existingEntries.map((item) => ({
        project: item.project,
        assignedAt: item.assignedAt || now,
        deadline: item.deadline || null,
      })),
      {
        project: projectId,
        assignedAt: now,
        deadline: parsedDeadline,
      },
    ];

    const updatedCandidate = await Candidate.findByIdAndUpdate(
      id,
      {
        $set: {
          assignedProject: candidate.assignedProject || projectId,
          assignedProjectAt: candidate.assignedProjectAt || now,
          assignedProjectDeadline:
            candidate.assignedProjectDeadline || parsedDeadline,
          assignedProjects: nextAssignedProjects,
        },
      },
      {
        returnDocument: "after",
      }
    )
      .populate({
        path: "user",
        select: "email accountStatus",
      })
      .populate("assignedProject", "name level type createdAt")
      .populate("assignedProjects.project", "name level type createdAt")
      .lean();

    if (!updatedCandidate) {
      throw new Error("Candidate project assignment failed.");
    }

    // Assignment succeeded; do not release reservation.
    reservation = null;

    if (candidate.user) {
      try {
        const deadlineLabel = parsedDeadline.toLocaleString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });

        const createdNotification = await Notification.create({
          recipient: candidate.user,
          recipientRole: "candidate",
          type: "project_assigned",
          title: "New Project Assigned",
          message: `Admin assigned you a new project "${project.name}" (Deadline: ${deadlineLabel}).`,
          relatedEntity: {
            entityType: "project",
            entityId: project._id,
          },
        });

        // Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
        // emitToUser(
        //   candidate.user,
        //   "notification:new",
        //   createdNotification.toObject()
        // );
      } catch (notificationError) {
        console.error(
          "Project assignment notification failed:",
          notificationError
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: `Project "${project.name}" assigned successfully.`,
      data: {
        ...updatedCandidate,
        fullName: `${updatedCandidate.firstName || ""} ${updatedCandidate.lastName || ""}`.trim(),
        email: updatedCandidate.user?.email || "",
        assignedProjects: normalizeAssignedProjects(updatedCandidate),
      },
    });
  } catch (error) {
    // Release reserved usage if candidate update failed
    if (reservation) {
      await Subscription.updateOne(
        {
          _id: reservation,
          "usage.projectsAssigned": { $gt: 0 },
        },
        {
          $inc: {
            "usage.projectsAssigned": -1,
          },
        }
      ).catch(() => {});
    }

    next(error);
  }
};



// GET /api/admin/jobs
export const getAllJobs = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const filter = {};

    // Validate job status filter
    const allowedStatuses = ["Draft", "Published", "Closed"];

    if (req.query.status) {
      if (!allowedStatuses.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid job status.",
        });
      }

      filter.status = req.query.status;
    }

    // Search by job title, location or company
    if (req.query.search?.trim()) {
      const search = req.query.search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const matchingCompanies = await Company.find({
        $or: [
          { legalName: { $regex: search, $options: "i" } },
          { brandName: { $regex: search, $options: "i" } },
        ],
      }).distinct("_id");

      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { "location.city": { $regex: search, $options: "i" } },
        { "location.country": { $regex: search, $options: "i" } },
        { company: { $in: matchingCompanies } },
      ];
    }

    const [
      jobs,
      total,
      totalJobs,
      publishedJobs,
      draftJobs,
      closedJobs,
    ] = await Promise.all([
      Job.find(filter)
        .populate(
          "company",
          "legalName brandName companyEmail website country city verificationStatus"
        )
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Job.countDocuments(filter),

      Job.countDocuments(),

      Job.countDocuments({ status: "Published" }),

      Job.countDocuments({ status: "Draft" }),

      Job.countDocuments({ status: "Closed" }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Jobs fetched successfully.",
      data: jobs,
      stats: {
        totalJobs,
        publishedJobs,
        draftJobs,
        closedJobs,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/jobs/:id
export const getJobById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    const job = await Job.findById(id)
      .populate(
        "company",
        "legalName brandName companyEmail website country city verificationStatus"
      )
      .lean();

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Job details fetched successfully.",
      data: job,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/project-feedbacks
export const getSubmittedProjectsForFeedback = async (req, res, next) => {
  try {
    const candidates = await Candidate.find({
      assignedProjects: {
        $elemMatch: {
          "submission.submittedAt": { $exists: true, $ne: null },
        },
      },
    })
      .select("firstName lastName user assignedProjects")
      .populate("user", "email")
      .populate("assignedProjects.project", "name level type subType")
      .populate("assignedProjects.submission.feedback.updatedBy", "email")
      .lean();

    const submissions = [];

    for (const candidate of candidates) {
      const candidateName =
        `${candidate.firstName || ""} ${candidate.lastName || ""}`.trim() ||
        "Candidate";
      const candidateEmail = candidate.user?.email || "";

      for (const item of candidate.assignedProjects || []) {
        if (!item?.project?._id || !item?.submission?.submittedAt) continue;

        const feedback = item.submission.feedback?.comment
          ? {
              comment: item.submission.feedback.comment,
              updatedAt: item.submission.feedback.updatedAt || null,
              updatedByEmail:
                item.submission.feedback.updatedBy?.email || "Admin",
            }
          : null;

        submissions.push({
          candidateId: candidate._id.toString(),
          candidateName,
          candidateEmail,
          projectId: item.project._id.toString(),
          projectName: item.project.name || "Project",
          projectLevel: item.project.level || "",
          projectType: item.project.type || item.project.subType || "",
          assignedAt: item.assignedAt || null,
          deadline: item.deadline || null,
          submission: {
            link: item.submission.link || "",
            zipFile:
              item.submission.zipFile?.url || item.submission.zipFile?.filename
                ? {
                    filename: item.submission.zipFile.filename || "",
                    originalName:
                      item.submission.zipFile.originalName ||
                      item.submission.zipFile.filename ||
                      "source-code.zip",
                    size: item.submission.zipFile.size || 0,
                    url:
                      item.submission.zipFile.url ||
                      `/project-submissions/zips/${item.submission.zipFile.filename}`,
                  }
                : null,
            images: Array.isArray(item.submission.images)
              ? item.submission.images
                  .filter((img) => img?.url || img?.filename)
                  .map((img) => ({
                    filename: img.filename || "",
                    originalName: img.originalName || img.filename || "image",
                    size: img.size || 0,
                    url:
                      img.url || `/project-submissions/images/${img.filename}`,
                  }))
              : [],
            submittedAt: item.submission.submittedAt,
            feedback,
          },
        });
      }
    }

    submissions.sort(
      (a, b) =>
        new Date(b.submission.submittedAt).getTime() -
        new Date(a.submission.submittedAt).getTime()
    );

    return res.status(200).json({
      success: true,
      message: "Submitted projects fetched successfully.",
      data: submissions,
    });
  } catch (error) {
    next(error);
  }
};

export const addProjectSubmissionFeedback = async (req, res, next) => {
  try {
    const { candidateId, projectId } = req.params;
    const comment =
      typeof req.body?.comment === "string" ? req.body.comment.trim() : "";

    if (
      !mongoose.isValidObjectId(candidateId) ||
      !mongoose.isValidObjectId(projectId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid candidate or project ID.",
      });
    }

    if (!comment) {
      return res.status(400).json({
        success: false,
        message: "Please enter feedback.",
      });
    }

    const candidate = await Candidate.findOne({
      _id: candidateId,
      "assignedProjects.project": projectId,
    })
      .select("user assignedProjects")
      .lean();

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Assigned project submission not found.",
      });
    }

    const entry = (candidate.assignedProjects || []).find(
      (item) => item.project?.toString() === projectId
    );

    if (!entry?.submission?.submittedAt) {
      return res.status(400).json({
        success: false,
        message: "This project has not been submitted yet.",
      });
    }

    const hadFeedback = Boolean(entry.submission?.feedback?.comment);

    const updated = await Candidate.findOneAndUpdate(
      {
        _id: candidateId,
        "assignedProjects.project": projectId,
      },
      {
        $set: {
          "assignedProjects.$.submission.feedback": {
            comment,
            updatedBy: req.user.id,
            updatedAt: new Date(),
            isPublic: false,
            publishStatus: "pending",
          },
        },
      },
      {
        returnDocument: "after",
      }
    )
      .select("assignedProjects")
      .populate("assignedProjects.submission.feedback.updatedBy", "email")
      .lean();

    const updatedEntry = (updated?.assignedProjects || []).find(
      (item) => item.project?.toString() === projectId
    );

    const fb = updatedEntry?.submission?.feedback;
    const feedback = fb?.comment
      ? {
          comment: fb.comment,
          updatedAt: fb.updatedAt || null,
          updatedByEmail: fb.updatedBy?.email || "Admin",
        }
      : null;

    if (candidate.user) {
      try {
        const projectDoc = await Project.findById(projectId)
          .select("name")
          .lean();
        const projectTitle = projectDoc?.name || "your submitted project";
        const snippet =
          comment.length > 140 ? `${comment.slice(0, 137)}...` : comment;

        const createdNotification = await Notification.create({
          recipient: candidate.user,
          recipientRole: "candidate",
          type: "project_feedback",
          title: hadFeedback
            ? "Project Feedback Updated"
            : "Project Feedback Received",
          message: `Admin reviewed "${projectTitle}": "${snippet}"`,
          relatedEntity: {
            entityType: "project",
            entityId: projectId,
          },
        });

        // Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
        // emitToUser(
        //   candidate.user,
        //   "notification:new",
        //   createdNotification.toObject()
        // );
      } catch (notificationError) {
        console.error(
          "Project feedback notification failed:",
          notificationError
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: hadFeedback
        ? "Feedback updated successfully."
        : "Feedback saved successfully.",
      data: {
        candidateId,
        projectId,
        feedback,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/applications
export const getAdminApplications  = async (req, res, next) => {
  
  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const filter = {};

    const allowedStatuses = [
      "Pending",
      "Under Review",
      "On-Hold",
      "Shortlisted",
      "Rejected",
      "Hired",
    ];

    // Status filter
    if (req.query.status && req.query.status !== "All") {
      if (!allowedStatuses.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid application status.",
        });
      }

      filter.status = req.query.status;
    }

    // Search across candidate, company, job and application ID
    if (req.query.search?.trim()) {
      const search = req.query.search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const regex = { $regex: search, $options: "i" };

      const [matchingUsers, matchingCandidates, matchingCompanies, matchingJobs] =
        await Promise.all([
          User.find({ email: regex }).distinct("_id"),

          Candidate.find({
            $or: [
              { firstName: regex },
              { lastName: regex },
              { phone: regex },
            ],
          }).distinct("_id"),

          Company.find({
            $or: [
              { brandName: regex },
              { legalName: regex },
            ],
          }).distinct("_id"),

          Job.find({
            $or: [
              { title: regex },
              { employmentType: regex },
            ],
          }).distinct("_id"),
        ]);

      const candidatesByEmail = matchingUsers.length
        ? await Candidate.find({
            user: { $in: matchingUsers },
          }).distinct("_id")
        : [];

      const candidateIds = [
        ...new Set([
          ...matchingCandidates.map(String),
          ...candidatesByEmail.map(String),
        ]),
      ];

      const searchConditions = [
        { candidate: { $in: candidateIds } },
        { company: { $in: matchingCompanies } },
        { job: { $in: matchingJobs } },
      ];

      if (mongoose.isValidObjectId(req.query.search.trim())) {
        searchConditions.push({
          _id: req.query.search.trim(),
        });
      }

      filter.$or = searchConditions;
    }

    // Sorting
    const sortOrder =
      req.query.sort === "Oldest" ? 1 : -1;

    const [applications, total, totalApplications] =
      await Promise.all([
        Application.find(filter)
          .populate({
            path: "candidate",
            select: "firstName lastName phone headline photo",
            populate: {
              path: "user",
              select: "email",
            },
          })
          .populate(
            "company",
            "brandName legalName companyEmail"
          )
          .populate(
            "job",
            "title employmentType workMode location"
          )
          .sort({ createdAt: sortOrder })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        Application.countDocuments(filter),

        Application.countDocuments(),
      ]);

    return res.status(200).json({
      success: true,
      message: "Applications fetched successfully.",
      data: {
        applications,
        stats: {
          totalApplications,
        },
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};



// Get shortlist requests for HHS Admin
export const getAdminShortlistRequests = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const filter = {};
    const allowedStatuses = [
      "Pending",
      "Processing",
      "Shortlisted",
      "Rejected",
    ];

    if (req.query.status && req.query.status !== "All") {
      if (!allowedStatuses.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid shortlist request status.",
        });
      }

      filter.status = req.query.status;
    }

    const [requests, total] = await Promise.all([
      CompanyShortlistRequest.find(filter)
        .populate("company", "brandName legalName")
        .populate("candidate", "firstName lastName")
        .populate({
          path: "application",
          select: "status createdAt",
          populate: {
            path: "job",
            select: "title",
          },
        })
        .populate("requestedBy", "email")
        .populate("adminResponse.reviewedBy", "email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      CompanyShortlistRequest.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Shortlist requests fetched successfully.",
      data: requests,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Admin approves a company shortlist request
export const approveAdminShortlistRequest = async (req, res, next) => {
  try {
    const { message = "" } = req.body || {};

    const request = await approveCompanyShortlistRequest(
      req.user.id,
      req.params.requestId,
      message
    );

    return res.status(200).json({
      success: true,
      message: "Shortlist request moved to processing successfully.",
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

// Admin rejects a company shortlist request
export const rejectAdminShortlistRequest = async (req, res, next) => {
  try {
    const { message = "" } = req.body || {};

    const request = await rejectCompanyShortlistRequest(
      req.user.id,
      req.params.requestId,
      message
    );

    return res.status(200).json({
      success: true,
      message: "Shortlist request rejected successfully.",
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

// Admin finally shortlists a company-requested candidate
export const shortlistAdminRequest = async (req, res, next) => {
  try {
    const { message = "" } = req.body || {};

    const request = await shortlistCompanyShortlistRequest(
      req.user.id,
      req.params.requestId,
      message,
    );

    return res.status(200).json({
      success: true,
      message: "Candidate shortlisted successfully.",
      data: request,
    });
  } catch (error) {
    next(error);
  }
};


export const getAdminInterviewRequests = async (req, res, next) => {
  try {
    const result = await getCompanyInterviewRequests({
      status: req.query.status || "Pending",
      page: req.query.page,
      limit: req.query.limit,
    });

    return res.status(200).json({
      success: true,
      data: result.requests,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const approveAdminInterviewRequest = async (req, res, next) => {
  try {
    const request = await approveCompanyInterviewRequest(
      req.user.id,
      req.params.requestId,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: "Interview request approved and interview scheduled successfully.",
      data: { request },
    });
  } catch (error) {
    next(error);
  }
};

export const rejectAdminInterviewRequest = async (req, res, next) => {
  try {
    const request = await rejectCompanyInterviewRequest(
      req.user.id,
      req.params.requestId,
      req.body.message || "",
    );

    return res.status(200).json({
      success: true,
      message: "Interview request rejected successfully.",
      data: { request },
    });
  } catch (error) {
    next(error);
  }
};

