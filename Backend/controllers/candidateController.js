
import { validateCandidateProfile } from "../validators/candidateValidator.js";

import {
  getCandidateProfileByUserId,
  saveCandidateProfile as saveProfile,
  publishCandidateProfile,
} from "../services/candidateService.js";
import Candidate from "../models/Candidate.js";
import User from "../models/User.js";
import fs from "fs/promises";
import path from "path";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import CandidateProject from "../models/CandidateProject.js";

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
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a profile photo.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile photo uploaded successfully.",
      data: {
        photo: req.file.filename,
        photoUrl: `/candidate-photos/${req.file.filename}`,
      },
    });
  } catch (error) {
    if (req.file?.path) {
      await fs.unlink(req.file.path).catch(() => {});
    }

    next(error);
  }
};


// POST: Upload or replace candidate resume
export const uploadMyCandidateResume = async (req, res, next) => {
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
      await fs.unlink(req.file.path).catch(() => {});

      return res.status(404).json({
        success: false,
        message: "Candidate profile not found.",
      });
    }

    // Keep the old filename so its file can be removed after saving.
    const oldFileName = candidate.resume?.fileName;

    candidate.resume = {
      fileName: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      uploadedAt: new Date(),
    };

    // Save new resume metadata in MongoDB.
    await candidate.save();

    // Remove the previous resume only after the new one is saved.
    if (oldFileName) {
      const oldFilePath = path.resolve(
        "uploads/candidates/resumes",
        path.basename(oldFileName)
      );

      await fs.unlink(oldFilePath).catch((error) => {
        if (error.code !== "ENOENT") {
          console.error("Old resume cleanup failed:", error.message);
        }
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
    // Remove the newly uploaded file if saving fails.
    if (req.file?.path) {
      await fs.unlink(req.file.path).catch(() => {});
    }

    next(error);
  }
};


// PATCH: Update candidate privacy settings
export const updateMyPrivacySettings = async (req, res, next) => {
  try {
    const {
      profileVisibility,
      showContactInformation,
      showResume,
    } = req.body;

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

    if (
      showResume !== undefined &&
      typeof showResume !== "boolean"
    ) {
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
      candidate.privacySettings.showContactInformation =
        showContactInformation;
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

    if (
      !updates ||
      typeof updates !== "object" ||
      Array.isArray(updates)
    ) {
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


export const downloadMyData = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-password -__v");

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
    user.password = await bcrypt.hash(
      randomBytes(48).toString("hex"),
      12
    );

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