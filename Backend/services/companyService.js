
import Company from "../models/Company.js";
import fs from "fs/promises";
import path from "path";

const allowedCompanyFields = [
  "legalName",
  "brandName",
  "website",
  "companyEmail",
  "country",
  "city",
  "businessAddress",
  "businessPhone",
  "registrationNumber",
  "evidenceDescription",
  "applicantName",
  "applicantTitle",
  "applicantAuthorized",
  "acceptEmployerPolicies",
  "acceptAntiFraudRules",
];

// Convert uploaded file information into database metadata
const createDocumentData = (file) => {
  if (!file) return undefined;

  return {
    storageKey: path
      .relative(process.cwd(), file.path)
      .split(path.sep)
      .join("/"),

    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
  };
};

// Delete newly uploaded files if the request fails
const deleteUploadedFiles = async (files = []) => {
  await Promise.all(
    files.map(async (file) => {
      try {
        await fs.unlink(file.path);
      } catch (error) {
        if (error.code !== "ENOENT") {
          console.error("Uploaded file cleanup failed:", error.message);
        }
      }
    })
  );
};

// Safely delete an old company document
const deleteStoredDocument = async (document) => {
  if (!document?.storageKey) return;

  try {
    const uploadRoot = path.resolve(
      process.cwd(),
      "uploads",
      "companies"
    );

    const filePath = path.resolve(
      process.cwd(),
      document.storageKey
    );

    const relativePath = path.relative(uploadRoot, filePath);

    // Prevent deletion outside the company uploads directory
    if (
      !relativePath ||
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      console.error("Invalid company document storage path.");
      return;
    }

    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Old document cleanup failed:", error.message);
    }
  }
};

export const submitCompanyProfile = async (
  userId,
  profileData,
  uploadedFiles = {}
) => {
  const newFiles = Object.values(uploadedFiles).flat();

  let company;

  try {
    company = await Company.findOne({ user: userId });

    if (
      company &&
      ["pending", "under_review", "approved"].includes(
        company.verificationStatus
      )
    ) {
      const error = new Error(
        "Your company application is already submitted or approved."
      );
      error.statusCode = 409;
      throw error;
    }

    // Accept only allowed company fields
    const cleanData = {};

    for (const field of allowedCompanyFields) {
      if (profileData[field] !== undefined) {
        cleanData[field] = profileData[field];
      }
    }

    const registrationDocument = uploadedFiles.evidenceFile?.[0];
    const identityDocument =
      uploadedFiles.applicantIdentityEvidence?.[0];

    // Ensure both documents exist, either previously or newly uploaded
    if (
      !(registrationDocument || company?.evidenceFile) ||
      !(identityDocument || company?.applicantIdentityEvidence)
    ) {
      const error = new Error(
        "Both company registration and applicant identity documents are required."
      );
      error.statusCode = 400;
      throw error;
    }

    // Keep references to old documents before replacing them
    const oldRegistrationDocument = company?.evidenceFile;
    const oldIdentityDocument = company?.applicantIdentityEvidence;

    if (registrationDocument) {
      cleanData.evidenceFile =
        createDocumentData(registrationDocument);
    }

    if (identityDocument) {
      cleanData.applicantIdentityEvidence =
        createDocumentData(identityDocument);
    }

    const submittedAt = new Date();

    const reviewDeadline = new Date(
      submittedAt.getTime() + 3 * 24 * 60 * 60 * 1000
    );

    if (!company) {
      company = new Company({
        user: userId,
        ...cleanData,
        verificationStatus: "pending",
        submittedAt,
        reviewDeadline,
      });
    } else {
      Object.assign(company, cleanData);

      company.verificationStatus = "pending";
      company.submittedAt = submittedAt;
      company.reviewDeadline = reviewDeadline;
      company.reviewedAt = null;
      company.reviewedBy = null;
      company.reviewNotes = "";
    }

    await company.save();

    // Delete replaced documents only after successful database save
    if (
      registrationDocument &&
      oldRegistrationDocument?.storageKey !==
        cleanData.evidenceFile?.storageKey
    ) {
      await deleteStoredDocument(oldRegistrationDocument);
    }

    if (
      identityDocument &&
      oldIdentityDocument?.storageKey !==
        cleanData.applicantIdentityEvidence?.storageKey
    ) {
      await deleteStoredDocument(oldIdentityDocument);
    }

    return company;
  } catch (error) {
    await deleteUploadedFiles(newFiles);
    throw error;
  }
};

export const getCompanyProfile = async (userId) => {
  const company = await Company.findOne({ user: userId });

  if (!company) {
    const error = new Error("Company profile not found.");
    error.statusCode = 404;
    throw error;
  }

  return company;
};
