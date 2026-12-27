
import mongoose from "mongoose";
import Company from "../models/Company.js";
import Recruiter from "../models/Recruiter.js";
import cloudinary from "../config/cloudinary.js";
import { Readable } from "stream";

const streamCloudinaryDocument = async (document, res, next) => {
  try {
    if (!document?.publicId) {
      return res.status(404).json({
        success: false,
        message: "Document not found in Cloudinary.",
      });
    }

    if (!ALLOWED_MIME_TYPES.has(document.mimeType)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported document format.",
      });
    }

    if (!["image", "raw"].includes(document.resourceType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document resource type.",
      });
    }

    const downloadUrl = cloudinary.utils.private_download_url(
      document.publicId,
      document.originalName?.split(".").pop() || "",
      {
        resource_type: document.resourceType,
        type: "authenticated",
        expires_at: Math.floor(Date.now() / 1000) + 60,
      }
    );

    const response = await fetch(downloadUrl);

    if (!response.ok || !response.body) {
      return res.status(404).json({
        success: false,
        message: "Unable to retrieve document from Cloudinary.",
      });
    }

    res.set({
      "Content-Type": document.mimeType,
      "Content-Disposition": `inline; filename="${document.originalName || "document"}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    });

    const fileStream = Readable.fromWeb(response.body);

fileStream.on("error", (error) => {
  if (!res.headersSent) {
    next(error);
  } else {
    res.destroy(error);
  }
});

fileStream.pipe(res);
  } catch (error) {
    next(error);
  }
};



// Allowed document types
const DOCUMENT_TYPES = {
  registration: {
    field: "evidenceFile",
  },
  identity: {
    field: "applicantIdentityEvidence",
  },
};

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

// GET /api/admin/companies/:id/documents/:type
export const viewCompanyDocument = async (req, res, next) => {
  try {
    const { id, type } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid company ID.",
      });
    }

    const documentConfig = DOCUMENT_TYPES[type];

    if (!documentConfig) {
      return res.status(400).json({
        success: false,
        message: "Invalid document type.",
      });
    }

    const company = await Company.findById(id).select(
      documentConfig.field
    );

    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company not found.",
      });
    }

    const document = company[documentConfig.field];

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Company document not found.",
      });
    }

    return streamCloudinaryDocument(document, res, next);
  } catch (error) {
    next(error);
  }
};




const RECRUITER_DOCUMENT_TYPES = {
  affiliation: {
    field: "affiliationProof",
    
  },
  identity: {
    field: "identityEvidence",
    
  },
};

// GET /api/admin/recruiters/:id/documents/:type
export const viewRecruiterDocument = async (req, res, next) => {
  try {
    const { id, type } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid recruiter ID.",
      });
    }

    const documentConfig = RECRUITER_DOCUMENT_TYPES[type];

    if (!documentConfig) {
      return res.status(400).json({
        success: false,
        message: "Invalid recruiter document type.",
      });
    }

    const recruiter = await Recruiter.findById(id).select(
      documentConfig.field
    );

    if (!recruiter) {
      return res.status(404).json({
        success: false,
        message: "Recruiter not found.",
      });
    }

    const document = recruiter[documentConfig.field];

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Recruiter document not found.",
      });
    }

    return streamCloudinaryDocument(document, res, next);
  } catch (error) {
    next(error);
  }
};

