
import mongoose from "mongoose";
import Company from "../models/Company.js";
import fs from "fs/promises";
import path from "path";
import { fileTypeFromFile } from "file-type";

// Private document storage directory
const UPLOAD_ROOT = path.resolve(
  process.cwd(),
  "uploads",
  "companies"
);

// Allowed document types
const DOCUMENT_TYPES = {
  registration: {
    field: "evidenceFile",
    directory: "registration-documents",
  },
  identity: {
    field: "applicantIdentityEvidence",
    directory: "identity-documents",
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

    // Validate company ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid company ID.",
      });
    }

    // Validate document type
    const documentConfig = DOCUMENT_TYPES[type];

    if (!documentConfig) {
      return res.status(400).json({
        success: false,
        message: "Invalid document type.",
      });
    }

    // Find company
    const company = await Company.findById(id).select(
      `${documentConfig.field}`
    );

    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company not found.",
      });
    }

    const document = company[documentConfig.field];

    if (!document || !document.storageKey) {
      return res.status(404).json({
        success: false,
        message: "Company document not found.",
      });
    }

    // Validate MIME type
    if (!ALLOWED_MIME_TYPES.has(document.mimeType)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported document format.",
      });
    }

    // Resolve and validate private storage path
    const expectedDirectory = path.resolve(
      UPLOAD_ROOT,
      documentConfig.directory
    );

    const filePath = path.resolve(
      process.cwd(),
      document.storageKey
    );

    const relativePath = path.relative(
      expectedDirectory,
      filePath
    );

    // Prevent path traversal and access outside expected folder
    if (
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath) ||
      relativePath === ""
    ) {
      return res.status(403).json({
        success: false,
        message: "Invalid document storage path.",
      });
    }

    // Verify that the file exists
    const fileStats = await fs.stat(filePath);

    if (!fileStats.isFile()) {
      return res.status(404).json({
        success: false,
        message: "Document file not found.",
      });
    }

        // Verify actual file content
    const detectedType = await fileTypeFromFile(filePath);

    if (!detectedType || detectedType.mime !== document.mimeType) {
      return res.status(400).json({
        success: false,
        message: "Document content verification failed.",
      });
    }

    // Set secure response headers
    res.set({
      "Content-Type": document.mimeType,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
      "Content-Length": fileStats.size,
    });

    return res.sendFile(filePath, (error) => {
      if (error && !res.headersSent) {
        next(error);
      }
    });
  } catch (error) {
    if (error.code === "ENOENT") {
      return res.status(404).json({
        success: false,
        message: "Document file not found.",
      });
    }

    next(error);
  }
};


import Recruiter from "../models/Recruiter.js";

// Private recruiter document storage
const RECRUITER_UPLOAD_ROOT = path.resolve(
  process.cwd(),
  "uploads",
  "recruiters"
);

const RECRUITER_DOCUMENT_TYPES = {
  affiliation: {
    field: "affiliationProof",
    directory: "affiliation-documents",
  },
  identity: {
    field: "identityEvidence",
    directory: "identity-documents",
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

    if (!document?.storageKey) {
      return res.status(404).json({
        success: false,
        message: "Recruiter document not found.",
      });
    }

    if (!ALLOWED_MIME_TYPES.has(document.mimeType)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported document format.",
      });
    }

    const expectedDirectory = path.resolve(
      RECRUITER_UPLOAD_ROOT,
      documentConfig.directory
    );

    const filePath = path.resolve(
      process.cwd(),
      document.storageKey
    );

    const relativePath = path.relative(
      expectedDirectory,
      filePath
    );

    if (
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath) ||
      relativePath === ""
    ) {
      return res.status(403).json({
        success: false,
        message: "Invalid document storage path.",
      });
    }

    const fileStats = await fs.stat(filePath);

    if (!fileStats.isFile()) {
      return res.status(404).json({
        success: false,
        message: "Document file not found.",
      });
    }

    const detectedType = await fileTypeFromFile(filePath);

    if (!detectedType || detectedType.mime !== document.mimeType) {
      return res.status(400).json({
        success: false,
        message: "Document content verification failed.",
      });
    }

    res.set({
      "Content-Type": document.mimeType,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
      "Content-Length": fileStats.size,
    });

    return res.sendFile(filePath, (error) => {
      if (error && !res.headersSent) {
        next(error);
      }
    });
  } catch (error) {
    if (error.code === "ENOENT") {
      return res.status(404).json({
        success: false,
        message: "Document file not found.",
      });
    }

    next(error);
  }
};

