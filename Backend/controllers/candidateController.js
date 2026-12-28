import { validateCandidateProfile } from "../validators/candidateValidator.js";

import {
  getCandidateProfileByUserId,
  saveCandidateProfile as saveProfile,
  publishCandidateProfile,
} from "../services/candidateService.js";
import mongoose from "mongoose";
import Candidate from "../models/Candidate.js";
import CandidateProject from "../models/CandidateProject.js";
import User from "../models/User.js";
import "../models/Plan.js";
import "../models/Project.js";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import uploadToCloudinary from "../utils/uploadToCloudinary.js";
import cloudinary from "../config/cloudinary.js";


// GET: Logged-in candidate profile
export const getMyCandidateProfile = async (req, res, next) => {
  try {
    const candidate = await getCandidateProfileByUserId(req.user.id);

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: candidate,
    });
  } catch (error) {
    next(error);
  }
};

// PUT: Save or update candidate profile
export const saveCandidateProfile = async (req, res, next) => {
  try {
    const errors = validateCandidateProfile(req.body);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Candidate profile validation failed.",
        errors,
      });
    }

    const candidate = await saveProfile(req.user.id, req.body);

    return res.status(200).json({
      success: true,
      message: "Candidate profile saved successfully.",
      data: candidate,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH: Publish candidate profile
export const publishMyCandidateProfile = async (req, res, next) => {
  try {
    const { candidate, errors } = await publishCandidateProfile(req.user.id);

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Please save your candidate profile before publishing.",
      });
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Your profile is not ready for publishing.",
        errors,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Your candidate profile has been published successfully.",
      data: candidate,
    });
  } catch (error) {
    next(error);
  }
};

export const uploadMyCandidatePhoto = async (req, res, next) => {
  let uploadedPublicId = null;
  let photoSaved = false;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a profile photo.",
      });
    }

    const candidate = await Candidate.findOne({ user: req.user.id });

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found. Please save your profile first.",
      });
    }

    const result = await uploadToCloudinary(req.file, {
      folder: "hhs/candidates/profile-photos",
      resource_type: "image",
    });

    uploadedPublicId = result.public_id;

    const oldPublicId = candidate.photo;

    candidate.photo = result.public_id;
    candidate.photoUrl = result.secure_url;

    await candidate.save();
    photoSaved = true;

    // Purani Cloudinary photo delete karo
    if (
      oldPublicId &&
      oldPublicId.startsWith("hhs/candidates/profile-photos/")
    ) {
      try {
        await cloudinary.uploader.destroy(oldPublicId, {
          resource_type: "image",
        });
      } catch (error) {
        console.error("Old candidate photo cleanup failed:", error.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Profile photo uploaded successfully.",
      data: {
        photo: candidate.photo,
        photoUrl: candidate.photoUrl,
      },
    });
  } catch (error) {
    if (uploadedPublicId && !photoSaved) {
      await cloudinary.uploader
        .destroy(uploadedPublicId, { resource_type: "image" })
        .catch(() => {});
    }

    next(error);
  }
};

// POST: Upload or replace candidate resume
export const uploadMyCandidateResume = async (req, res, next) => {
  let uploadedPublicId = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a resume file.",
      });
    }

    const candidate = await Candidate.findOne({
      user: req.user.id,
    });

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found.",
      });
    }

    const result = await uploadToCloudinary(req.file, {
      folder: "hhs/candidates/resumes",
      resource_type: "raw",
    });

    uploadedPublicId = result.public_id;

    const oldPublicId = candidate.resume?.publicId;

    candidate.resume = {
      fileName: result.public_id,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      uploadedAt: new Date(),
      publicId: result.public_id,
      url: result.secure_url,
    };

    await candidate.save();

    // Delete old Cloudinary resume only after the new resume is saved.
    if (oldPublicId) {
      await cloudinary.uploader
        .destroy(oldPublicId, { resource_type: "raw" })
        .catch((error) => {
          console.error("Old resume cleanup failed:", error.message);
        });
    }

    return res.status(200).json({
      success: true,
      message: "Resume uploaded successfully.",
      data: {
        resume: candidate.resume,
      },
    });
  } catch (error) {
    // Clean up the newly uploaded file if saving fails.
    if (uploadedPublicId) {
      await cloudinary.uploader
        .destroy(uploadedPublicId, { resource_type: "raw" })
        .catch(() => {});
    }

    next(error);
  }
};
// PATCH: Update candidate privacy settings
export const updateMyPrivacySettings = async (req, res, next) => {
  try {
    const { profileVisibility, showContactInformation, showResume } = req.body;

    // Validate profile visibility
    if (
      profileVisibility !== undefined &&
      !["Public", "Private"].includes(profileVisibility)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid profile visibility value.",
      });
    }

    // Validate boolean privacy settings
    if (
      showContactInformation !== undefined &&
      typeof showContactInformation !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "Show contact information must be a boolean.",
      });
    }

    if (showResume !== undefined && typeof showResume !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Show resume must be a boolean.",
      });
    }

    // Prevent empty updates
    if (
      profileVisibility === undefined &&
      showContactInformation === undefined &&
      showResume === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one privacy setting.",
      });
    }

    const candidate = await Candidate.findOne({
      user: req.user.id,
    });

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found.",
      });
    }

    // Update only the provided settings
    if (profileVisibility !== undefined) {
      candidate.profileVisibility = profileVisibility;
    }

    if (showContactInformation !== undefined) {
      candidate.privacySettings.showContactInformation = showContactInformation;
    }

    if (showResume !== undefined) {
      candidate.privacySettings.showResume = showResume;
    }

    await candidate.save();

    return res.status(200).json({
      success: true,
      message: "Privacy settings updated successfully.",
      data: {
        profileVisibility: candidate.profileVisibility,
        privacySettings: candidate.privacySettings,
      },
    });
  } catch (error) {
    next(error);
  }
};

const DEFAULT_NOTIFICATION_SETTINGS = {
  applicationUpdates: true,
  jobRecommendations: true,
  companyMessages: true,
  emailNotifications: true,
  platformAnnouncements: true,
};

// Get notification settings
export const getMyNotificationSettings = async (req, res) => {
  try {
    const candidate = await Candidate.findOne({
      user: req.user.id,
    }).select("notificationSettings");

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        notificationSettings: {
          ...DEFAULT_NOTIFICATION_SETTINGS,
          ...(candidate.notificationSettings?.toObject?.() ||
            candidate.notificationSettings ||
            {}),
        },
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch notification settings.",
    });
  }
};

// Update notification settings
export const updateMyNotificationSettings = async (req, res) => {
  try {
    const allowedFields = Object.keys(DEFAULT_NOTIFICATION_SETTINGS);
    const updates = req.body;

    if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification settings.",
      });
    }

    const fields = Object.keys(updates);

    if (
      fields.length === 0 ||
      fields.some((field) => !allowedFields.includes(field)) ||
      fields.some((field) => typeof updates[field] !== "boolean")
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid notification settings.",
      });
    }

    const candidate = await Candidate.findOne({
      user: req.user.id,
    });

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found.",
      });
    }

    for (const field of fields) {
      candidate.notificationSettings[field] = updates[field];
    }

    await candidate.save();

    return res.status(200).json({
      success: true,
      message: "Notification settings updated successfully.",
      data: {
        notificationSettings: candidate.notificationSettings,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to update notification settings.",
    });
  }
};

const SUBMISSION_EDIT_WINDOW_MS = 24 * 60 * 60 * 1000;

const formatProjectSubmission = (submission) => {
  if (!submission?.submittedAt) return null;

  const submittedTime = new Date(submission.submittedAt).getTime();
  const canUpdate =
    !Number.isNaN(submittedTime) &&
    Date.now() - submittedTime <= SUBMISSION_EDIT_WINDOW_MS;

  return {
    link: submission.link || "",
    zipFile:
      submission.zipFile?.url || submission.zipFile?.filename
        ? {
            filename: submission.zipFile.filename || "",
            originalName:
              submission.zipFile.originalName ||
              submission.zipFile.filename ||
              "source-code.zip",
            size: submission.zipFile.size || 0,
            url: submission.zipFile.url || "",
          }
        : null,

    images: Array.isArray(submission.images)
      ? submission.images
          .filter((img) => img?.url || img?.filename)
          .map((img) => ({
            filename: img.filename || "",
            originalName: img.originalName || img.filename || "image",
            size: img.size || 0,
            url: img.url || "",
          }))
      : [],
    submittedAt: submission.submittedAt,
    canUpdate,
    feedback: submission.feedback?.comment
      ? {
          comment: submission.feedback.comment,
          updatedAt: submission.feedback.updatedAt || null,
          isPublic: Boolean(submission.feedback.isPublic),
          publishStatus: submission.feedback.publishStatus || "pending",
        }
      : null,
  };
};

// Logged-in candidate's admin-assigned projects
export const getMyAssignedProjects = async (req, res, next) => {
  try {
    const candidate = await Candidate.findOne({ user: req.user.id })
      .select(
        "assignedProject assignedProjectAt assignedProjectDeadline assignedProjects",
      )
      .populate(
        "assignedProject",
        "name description features level type createdAt",
      )
      .populate(
        "assignedProjects.project",
        "name description features level type createdAt",
      )
      .lean();

    if (!candidate) {
      return res.status(200).json({
        success: true,
        data: [],
      });
    }

    const entries = [];
    const seenIds = new Set();

    if (Array.isArray(candidate.assignedProjects)) {
      for (const item of candidate.assignedProjects) {
        if (item?.project?._id) {
          const idStr = item.project._id.toString();
          if (!seenIds.has(idStr)) {
            seenIds.add(idStr);
            entries.push({
              _id: idStr,
              name: item.project.name || "",
              description: item.project.description || "",
              features: item.project.features || "",
              level: item.project.level || "",
              type: item.project.type || item.project.subType || "",
              assignedAt: item.assignedAt || null,
              deadline: item.deadline || null,
              submission: formatProjectSubmission(item.submission),
            });
          }
        }
      }
    }

    if (candidate.assignedProject?._id) {
      const legacyId = candidate.assignedProject._id.toString();
      if (!seenIds.has(legacyId)) {
        entries.push({
          _id: legacyId,
          name: candidate.assignedProject.name || "",
          description: candidate.assignedProject.description || "",
          features: candidate.assignedProject.features || "",
          level: candidate.assignedProject.level || "",
          type:
            candidate.assignedProject.type ||
            candidate.assignedProject.subType ||
            "",
          assignedAt: candidate.assignedProjectAt || null,
          deadline: candidate.assignedProjectDeadline || null,
          submission: null,
        });
      }
    }

    entries.sort((a, b) => {
      const timeA = a.assignedAt ? new Date(a.assignedAt).getTime() : 0;
      const timeB = b.assignedAt ? new Date(b.assignedAt).getTime() : 0;
      return timeB - timeA;
    });

    return res.status(200).json({
      success: true,
      message: "Assigned projects fetched successfully.",
      data: entries,
    });
  } catch (error) {
    next(error);
  }
};

export const submitMyAssignedProject = async (req, res, next) => {
  const uploadedFiles = [];

  try {
    const { projectId } = req.params;

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const rawLink =
      typeof req.body?.link === "string" ? req.body.link.trim() : "";

    if (rawLink) {
      if (rawLink.length > 1000) {
        return res.status(400).json({
          success: false,
          message: "Project link cannot exceed 1000 characters.",
        });
      }

      try {
        const parsedUrl = new URL(rawLink);

        if (
          parsedUrl.protocol !== "http:" &&
          parsedUrl.protocol !== "https:"
        ) {
          throw new Error("Invalid protocol");
        }
      } catch {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid HTTP or HTTPS project link.",
        });
      }
    }

    const zipUpload = req.files?.sourceCodeZip?.[0] || null;
    const imageUploads = req.files?.images || [];

    if (!rawLink && !zipUpload && imageUploads.length === 0) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide at least one option: a project link, a source code ZIP, or an image.",
      });
    }

    const candidate = await Candidate.findOne({
      user: req.user.id,
    })
      .select(
        "assignedProject assignedProjectAt assignedProjectDeadline assignedProjects",
      )
      .lean();

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found.",
      });
    }

    const assignedProjects = Array.isArray(candidate.assignedProjects)
      ? [...candidate.assignedProjects]
      : [];

    let entry = assignedProjects.find(
      (item) => item.project?.toString() === projectId,
    );

    if (!entry && candidate.assignedProject?.toString() === projectId) {
      assignedProjects.push({
        project: candidate.assignedProject,
        assignedAt: candidate.assignedProjectAt || new Date(),
        deadline: candidate.assignedProjectDeadline || null,
      });

      entry = assignedProjects[assignedProjects.length - 1];
    }

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "This project is not assigned to your account.",
      });
    }

    if (entry.submission?.submittedAt) {
      const submittedTime = new Date(
        entry.submission.submittedAt,
      ).getTime();

      if (
        !Number.isNaN(submittedTime) &&
        Date.now() - submittedTime > SUBMISSION_EDIT_WINDOW_MS
      ) {
        return res.status(403).json({
          success: false,
          message:
            "Submission update window has expired (updates are only allowed within 24 hours of submission).",
        });
      }
    }

    // Upload new files to Cloudinary before deleting previous assets.
 let newZip = entry.submission?.zipFile || {
  filename: "",
  originalName: "",
  size: 0,
  publicId: "",
  url: "",
};

let newImages = [...(entry.submission?.images || [])];

    try {
      if (zipUpload) {
        const zipResult = await uploadToCloudinary(zipUpload, {
          folder: "hhs/candidates/project-submissions/zips",
          resource_type: "raw",
        });

        uploadedFiles.push({
          publicId: zipResult.public_id,
          resourceType: "raw",
        });

        newZip = {
          filename: zipResult.public_id,
          originalName: zipUpload.originalname,
          size: zipUpload.size,
          publicId: zipResult.public_id,
          url: zipResult.secure_url,
        };
       
      }

      if (imageUploads.length > 0) {
        const results = await Promise.all(
          imageUploads.map(async (img) => {
            const imgResult = await uploadToCloudinary(img, {
              folder: "hhs/candidates/project-submissions/images",
              resource_type: "image",
            });

            uploadedFiles.push({
              publicId: imgResult.public_id,
              resourceType: "image",
            });

            return {
              filename: imgResult.public_id,
              originalName: img.originalname,
              size: img.size,
              publicId: imgResult.public_id,
              url: imgResult.secure_url,
            };
          }),
        );

        newImages = results;
      }
    } catch (uploadError) {
      await Promise.all(
        uploadedFiles.map((file) =>
          cloudinary.uploader
            .destroy(file.publicId, {
              resource_type: file.resourceType,
            })
            .catch(() => {}),
        ),
      );

      uploadedFiles.length = 0;
      throw uploadError;
    }

    // Keep previous submission files until the new submission is saved.
    const oldZipPublicId = entry.submission?.zipFile?.publicId;

    const oldImagePublicIds = Array.isArray(entry.submission?.images)
      ? entry.submission.images
          .map((img) => img?.publicId)
          .filter(Boolean)
      : [];


    const newSubmission = {
      link: rawLink,
      zipFile: newZip,
      images: newImages,
      submittedAt: new Date(),
      feedback: entry.submission?.feedback || {
        comment: "",
        updatedBy: null,
        updatedAt: null,
      },
    };

    entry.submission = newSubmission;

    await Candidate.updateOne(
      { _id: candidate._id },
      { $set: { assignedProjects } },
      { runValidators: true },
    );

    // Delete old Cloudinary files only after MongoDB saves the new submission.
   if (zipUpload && oldZipPublicId) {
  await cloudinary.uploader
    .destroy(oldZipPublicId, { resource_type: "raw" })
    .catch((error) => {
      console.error("Old project ZIP cleanup failed:", error.message);
    });
}

   if (imageUploads.length > 0) {
  await Promise.all(
    oldImagePublicIds.map((publicId) =>
      cloudinary.uploader
        .destroy(publicId, { resource_type: "image" })
        .catch((error) => {
          console.error("Old project image cleanup failed:", error.message);
        }),
    ),
  );
}

    return res.status(200).json({
      success: true,
      message: "Project submitted successfully.",
      data: {
        projectId,
        submission: formatProjectSubmission(newSubmission),
      },
    });
  } catch (error) {
    // Remove newly uploaded files if the submission fails.
    await Promise.all(
      uploadedFiles.map((file) =>
        cloudinary.uploader
          .destroy(file.publicId, {
            resource_type: file.resourceType,
          })
          .catch(() => {}),
      ),
    );

    next(error);
  }
};

// Approve or decline public visibility of admin feedback for an assigned project
export const updateAssignedProjectFeedbackVisibility = async (
  req,
  res,
  next,
) => {
  try {
    const { projectId } = req.params;
    const { decision } = req.body;

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    if (!["approved", "declined"].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: "Decision must be 'approved' or 'declined'.",
      });
    }

    const candidate = await Candidate.findOne({
      user: req.user.id,
      "assignedProjects.project": projectId,
    })
      .select("_id assignedProjects")
      .lean();

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Assigned project not found.",
      });
    }

    const entry = (candidate.assignedProjects || []).find(
      (item) => item.project?.toString() === projectId,
    );

    if (!entry?.submission?.feedback?.comment) {
      return res.status(404).json({
        success: false,
        message: "No admin feedback found for this project.",
      });
    }

    const isPublic = decision === "approved";

    await Candidate.updateOne(
      {
        _id: candidate._id,
        "assignedProjects.project": projectId,
      },
      {
        $set: {
          "assignedProjects.$.submission.feedback.isPublic": isPublic,
          "assignedProjects.$.submission.feedback.publishStatus": decision,
        },
      },
    );

    return res.status(200).json({
      success: true,
      message: isPublic
        ? "Feedback published on your public profile."
        : "Feedback declined and kept private.",
      data: {
        projectId,
        feedback: {
          comment: entry.submission.feedback.comment,
          updatedAt: entry.submission.feedback.updatedAt || null,
          isPublic,
          publishStatus: decision,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

const computeAssignedProjectProgress = ({
  isSubmitted,
  assignedAt,
  deadline,
  nowMs,
}) => {
  if (isSubmitted) return 100;

  const assignedMs = assignedAt ? new Date(assignedAt).getTime() : NaN;
  const deadlineMs = deadline ? new Date(deadline).getTime() : NaN;

  if (
    Number.isNaN(assignedMs) ||
    Number.isNaN(deadlineMs) ||
    deadlineMs <= assignedMs
  ) {
    return 0;
  }

  const ratio = (nowMs - assignedMs) / (deadlineMs - assignedMs);
  return Math.min(95, Math.max(0, Math.round(ratio * 100)));
};

export const getMyDashboardOverview = async (req, res, next) => {
  try {
    const [user, candidate] = await Promise.all([
      User.findById(req.user.id)
        .select("accountStatus subscriptionPlan subscriptionAssignedAt")
        .populate("subscriptionPlan", "type title detail")
        .lean(),
      Candidate.findOne({ user: req.user.id })
        .select("_id assignedProjects")
        .populate("assignedProjects.project", "name createdAt")
        .lean(),
    ]);

    const plan = user?.subscriptionPlan || null;
    const rawPlanTitle =
      typeof plan?.title === "string" ? plan.title.trim() : "";
    const isPaidPlan = Boolean(rawPlanTitle && !/\bfree\b/i.test(rawPlanTitle));
    const planTitle = rawPlanTitle || "Free Plan";
    const rawAccountStatus = user?.accountStatus || "active";
    const membershipStatus =
      rawAccountStatus.charAt(0).toUpperCase() + rawAccountStatus.slice(1);

    const membership = {
      planId: plan?._id?.toString() || null,
      planTitle,
      planType: plan?.type || "Candidate",
      planDetail:
        plan?.detail || "Your current HHS membership and project access.",
      isPaidPlan,
      projectAccess: isPaidPlan
        ? "Unlimited Projects"
        : "Free Projects (1 Assigned)",
      membershipStatus,
      assignedAt: user?.subscriptionAssignedAt || null,
    };

    const combinedProjects = [];

    if (candidate?._id) {
      const personalProjects = await CandidateProject.find({
        candidate: candidate._id,
      })
        .select("title status createdAt updatedAt")
        .sort({ updatedAt: -1, createdAt: -1 })
        .limit(5)
        .lean();

      for (const proj of personalProjects) {
        const isCompleted = proj.status === "Completed";
        combinedProjects.push({
          id: `personal-${proj._id.toString()}`,
          title: proj.title || "Project",
          category: "Personal Project",
          status: proj.status || "In Progress",
          progress: isCompleted ? 100 : 50,
          activityAt: proj.updatedAt || proj.createdAt || null,
          path: "/candidate/dashboard/projects",
        });
      }

      const seenAssignedIds = new Set();
      const nowMs = Date.now();

      if (Array.isArray(candidate.assignedProjects)) {
        for (const item of candidate.assignedProjects) {
          if (!item?.project?._id) continue;
          const projId = item.project._id.toString();
          if (seenAssignedIds.has(projId)) continue;
          seenAssignedIds.add(projId);

          const isSubmitted = Boolean(item.submission?.submittedAt);
          const deadlineMs = item.deadline
            ? new Date(item.deadline).getTime()
            : NaN;
          const isOverdue =
            !isSubmitted && !Number.isNaN(deadlineMs) && deadlineMs < nowMs;

          combinedProjects.push({
            id: `assigned-${projId}`,
            title: item.project.name || "Assigned Project",
            category: "HHS Assigned Project",
            status: isSubmitted
              ? "Submitted"
              : isOverdue
                ? "Overdue"
                : "In Progress",
            progress: computeAssignedProjectProgress({
              isSubmitted,
              assignedAt: item.assignedAt || item.project.createdAt,
              deadline: item.deadline,
              nowMs,
            }),
            activityAt:
              item.submission?.submittedAt ||
              item.assignedAt ||
              item.project.createdAt ||
              null,
            path: "/candidate/dashboard/company-projects",
          });
        }
      }
    }

    combinedProjects.sort((a, b) => {
      const timeA = a.activityAt ? new Date(a.activityAt).getTime() : 0;
      const timeB = b.activityAt ? new Date(b.activityAt).getTime() : 0;
      return timeB - timeA;
    });

    return res.status(200).json({
      success: true,
      message: "Dashboard overview fetched successfully.",
      data: {
        membership,
        recentProjects: combinedProjects.slice(0, 5),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const downloadMyData = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("-password -__v");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    const candidate = await Candidate.findOne({
      user: req.user.id,
    }).select("-__v");

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Account data retrieved successfully.",
      data: {
        account: user,
        candidate,
        exportedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteMyAccount = async (req, res, next) => {
  try {
    const user = await User.findOne({
      _id: req.user.id,
      role: "candidate",
      accountStatus: "active",
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Active candidate account not found.",
      });
    }

    const candidate = await Candidate.findOne({
      user: user._id,
    });

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found.",
      });
    }

    // Anonymize candidate's personal and professional information.
    candidate.firstName = "Deleted";
    candidate.lastName = "Candidate";
    candidate.phone = "";
    candidate.contactEmail = "";
    candidate.photo = "";

    candidate.headline = "";
    candidate.bio = "";
    candidate.targetRole = "";
    candidate.customRole = "";
    candidate.preferredRoles = [];

    candidate.location = {
      country: "",
      city: "",
    };

    candidate.links = {
      linkedIn: "",
      portfolio: "",
    };

    candidate.skills = [];
    candidate.experience = [];
    candidate.education = [];
    candidate.languages = [];

    candidate.availability = "Not looking";
    candidate.workPreference = "Any";
    candidate.totalExperienceYears = 0;
    candidate.expectedSalary = undefined;

    candidate.profileStatus = "Draft";
    candidate.profileVisibility = "Private";

    candidate.privacySettings = {
      showContactInformation: false,
      showResume: false,
    };

    candidate.notificationSettings = {
      applicationUpdates: false,
      jobRecommendations: false,
      companyMessages: false,
      emailNotifications: false,
      platformAnnouncements: false,
    };

    // Retain assigned project references for historical records.
    await candidate.save();

    // Delete candidate's personal portfolio projects.
    await CandidateProject.deleteMany({
      candidate: candidate._id,
    });

    // Replace login identity with a non-personal unique email.
    user.email = `deleted-${user._id}@deleted.hhs.invalid`;

    // Replace the old password with a random, unusable credential.
    user.password = await bcrypt.hash(randomBytes(48).toString("hex"), 12);

    user.accountStatus = "deactivated";
    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    user.isEmailVerified = false;
    user.emailVerifiedAt = null;
    user.lastLoginAt = null;

    await user.save();

    return res.status(200).json({
      success: true,
      message:
        "Your account has been deleted and your personal information has been anonymized.",
    });
  } catch (error) {
    next(error);
  }
};
