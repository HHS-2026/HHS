
import uploadToCloudinary from "../utils/uploadToCloudinary.js";
import cloudinary from "../config/cloudinary.js";
import Recruiter from "../models/Recruiter.js";

import {
  getRecruiterProfiles,
  getRecruiterProfile,
  saveRecruiterDraft,
  updateRecruiterDraft,
  submitRecruiterApplication,
} from "../services/recruiterService.js";

// Uploaded file ka metadata prepare karna
const getDocumentData = async (file, folder) => {
  if (!file) return undefined;

  const resourceType =
    file.mimetype === "application/pdf" ? "raw" : "image";

  const result = await uploadToCloudinary(file, {
    folder,
    resource_type: resourceType,
    type: "authenticated",
  });

  return {
    storageKey: "",
    publicId: result.public_id,
    url: result.secure_url,
    resourceType,
    deliveryType: result.type,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
  };
};

// Allowed fields ko request body se extract karna
const getRecruiterFormData = (body = {}) => {
  const allowedFields = [
    "fullName",
    "email",
    "phone",
    "jobTitle",
    "responsibilities",
    "administratorName",
    "administratorEmail",
    "administratorConfirmed",
    "acceptConductPolicy",
    "acceptPrivacyPolicy",
    "acceptAntiFraudRules",
  ];

  const profileData = {};

  allowedFields.forEach((field) => {
    if (body[field] !== undefined) {
      profileData[field] = body[field];
    }
  });

  return profileData;
};

// Uploaded documents ko profile data mein add karna
const addRecruiterDocuments = async (
  req,
  profileData,
  uploadedDocuments
) => {
  const affiliationProof = await getDocumentData(
    req.files?.affiliationProof?.[0],
    "hhs/recruiters/affiliation-proofs"
  );

  if (affiliationProof) {
    uploadedDocuments.push(affiliationProof);
    profileData.affiliationProof = affiliationProof;
  }

  const identityEvidence = await getDocumentData(
    req.files?.identityEvidence?.[0],
    "hhs/recruiters/identity-documents"
  );

  if (identityEvidence) {
    uploadedDocuments.push(identityEvidence);
    profileData.identityEvidence = identityEvidence;
  }

  return profileData;
};

const deleteCloudinaryDocuments = async (documents = []) => {
  await Promise.all(
    documents.map(async (document) => {
      if (!document?.publicId) return;

      try {
        await cloudinary.uploader.destroy(document.publicId, {
          resource_type: document.resourceType || "raw",
          type: document.deliveryType || "authenticated",
        });
      } catch (error) {
        console.error("Cloudinary document cleanup failed:", error.message);
      }
    })
  );
};

// GET /api/recruiters/me
export const getMyRecruiterProfiles = async (req, res, next) => {
  try {
    const recruiters = await getRecruiterProfiles(req.user.id);

    return res.status(200).json({
      success: true,
      results: recruiters.length,
      data: recruiters,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/recruiters/:id
export const getMyRecruiterProfile = async (req, res, next) => {
  try {
    const recruiter = await getRecruiterProfile(
      req.user.id,
      req.params.id
    );

    if (!recruiter) {
      return res.status(404).json({
        success: false,
        message: "Recruiter profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: recruiter,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/recruiters/profile
export const saveMyRecruiterDraft = async (req, res, next) => {
  const uploadedDocuments = [];

  try {
    const profileData = getRecruiterFormData(req.body);

    await addRecruiterDocuments(req, profileData, uploadedDocuments);

    const recruiter = await saveRecruiterDraft(
      req.user.id,
      profileData
    );

    return res.status(201).json({
      success: true,
      message: "Recruiter draft saved successfully.",
      recruiter,
    });
  } catch (error) {
    await deleteCloudinaryDocuments(uploadedDocuments);
    next(error);
  }
};

// PUT /api/recruiters/profile/:id
export const updateMyRecruiterDraft = async (req, res, next) => {
  const uploadedDocuments = [];

  try {
    const profileData = getRecruiterFormData(req.body);
    const existingRecruiter = await getRecruiterProfile(
  req.user.id,
  req.params.id
);

const oldDocuments = [];

if (req.files?.affiliationProof?.[0] && existingRecruiter?.affiliationProof) {
  oldDocuments.push(existingRecruiter.affiliationProof);
}

if (req.files?.identityEvidence?.[0] && existingRecruiter?.identityEvidence) {
  oldDocuments.push(existingRecruiter.identityEvidence);
}
    await addRecruiterDocuments(req, profileData, uploadedDocuments);

    const recruiter = await updateRecruiterDraft(
      req.user.id,
      req.params.id,
      profileData
    );

    await deleteCloudinaryDocuments(oldDocuments);
    return res.status(200).json({
      success: true,
      message: "Recruiter draft updated successfully.",
      recruiter,
    });
  } catch (error) {
    await deleteCloudinaryDocuments(uploadedDocuments);
    next(error);
  }
};

// POST /api/recruiters/submit/:id
export const submitMyRecruiterApplication = async (req, res, next) => {
  try {
    const recruiter = await submitRecruiterApplication(
      req.user.id,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: "Recruiter application submitted successfully.",
      data: recruiter,
    });
  } catch (error) {
    next(error);
  }
};
