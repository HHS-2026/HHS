
import mongoose from "mongoose";

import Company from "../models/Company.js";
import Recruiter from "../models/Recruiter.js";
import Candidate from "../models/Candidate.js";
import User from "../models/User.js";
import Job from "../models/Job.js";
import Project from "../models/Project.js";
import Application from "../models/Application.js";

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
        new: true,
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
        new: true,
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
      !["not_submitted", "under_review"].includes(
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
  try {
    const { id } = req.params;
    const { projectId } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid candidate ID.",
      });
    }

    if (!projectId || !mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid project to assign.",
      });
    }

    const [candidate, project] = await Promise.all([
      Candidate.findById(id)
        .select("user assignedProject assignedProjectAt assignedProjects")
        .populate({
          path: "user",
          select: "subscriptionPlan",
          populate: {
            path: "subscriptionPlan",
            select: "type title",
          },
        })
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

    const planMeta = getCandidatePlanMeta(candidate.user);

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
      });
      existingProjectIds.unshift(candidate.assignedProject.toString());
    }

    if (existingProjectIds.includes(projectId.toString())) {
      return res.status(409).json({
        success: false,
        message: "This project is already assigned to this candidate.",
      });
    }

    if (
      planMeta.maxAssignedProjects !== null &&
      existingEntries.length >= planMeta.maxAssignedProjects
    ) {
      return res.status(400).json({
        success: false,
        message: "A project is already assigned to this candidate.",
      });
    }

    const now = new Date();
    const nextAssignedProjects = [
      ...existingEntries.map((item) => ({
        project: item.project,
        assignedAt: item.assignedAt || now,
      })),
      {
        project: projectId,
        assignedAt: now,
      },
    ];

    const updatedCandidate = await Candidate.findByIdAndUpdate(
      id,
      {
        $set: {
          assignedProject: candidate.assignedProject || projectId,
          assignedProjectAt: candidate.assignedProjectAt || now,
          assignedProjects: nextAssignedProjects,
        },
      },
      { returnDocument: "after" }
    )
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

    if (!updatedCandidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate not found.",
      });
    }

    const updatedPlanMeta = getCandidatePlanMeta(updatedCandidate.user);
    const assignedProjects = normalizeAssignedProjects(updatedCandidate);

    return res.status(200).json({
      success: true,
      message: `Project "${project.name}" assigned successfully.`,
      data: {
        ...updatedCandidate,
        fullName: `${updatedCandidate.firstName || ""} ${updatedCandidate.lastName || ""}`.trim(),
        email: updatedCandidate.user?.email || "",
        profileCompleteness: isCandidateProfileComplete(updatedCandidate)
          ? "complete"
          : "incomplete",
        assignedProjects,
        ...updatedPlanMeta,
      },
    });
  } catch (error) {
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


