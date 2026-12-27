
import Company from "../models/Company.js";
import uploadToCloudinary from "../utils/uploadToCloudinary.js";
import cloudinary from "../config/cloudinary.js";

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
const createDocumentData = async (file, options = {}) => {
  if (!file) return undefined;

  const resourceType =
    file.mimetype === "application/pdf" ? "raw" : "image";

 const result = await uploadToCloudinary(file, {
  folder: options.folder,
  resource_type: resourceType,
  type: "authenticated",
  access_control: [
    {
      access_type: "token",
    },
  ],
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
// Delete newly uploaded files if the request fails
const deleteUploadedFiles = async (documents = []) => {
  await Promise.all(
    documents.map(async (document) => {
      if (!document?.publicId) return;

      try {
        await cloudinary.uploader.destroy(document.publicId, {
          resource_type: document.resourceType || "raw",
          type: document.deliveryType || "authenticated",
        });
      } catch (error) {
        console.error(
          "Cloudinary uploaded document cleanup failed:",
          error.message
        );
      }
    })
  );
};

// Safely delete an old company document
const deleteStoredDocument = async (document) => {
  if (!document?.publicId) return;

  try {
    await cloudinary.uploader.destroy(document.publicId, {
  resource_type: document.resourceType || "raw",
  type: document.deliveryType || "authenticated",
});
  } catch (error) {
    console.error("Old Cloudinary document cleanup failed:", error.message);
  }
};

export const submitCompanyProfile = async (
  userId,
  profileData,
  uploadedFiles = {}
) => {
  const newDocuments = [];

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
  const document = await createDocumentData(registrationDocument, {
    folder: "hhs/companies/registration-documents",
  });

  newDocuments.push(document);
  cleanData.evidenceFile = document;
}

if (identityDocument) {
  const document = await createDocumentData(identityDocument, {
    folder: "hhs/companies/identity-documents",
  });

  newDocuments.push(document);
  cleanData.applicantIdentityEvidence = document;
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
  oldRegistrationDocument?.publicId
) {
  await deleteStoredDocument(oldRegistrationDocument);
}

if (
  identityDocument &&
  oldIdentityDocument?.publicId
) {
  await deleteStoredDocument(oldIdentityDocument);
}

    return company;
} catch (error) {
  await deleteUploadedFiles(newDocuments);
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