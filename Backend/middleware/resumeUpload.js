
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";

const resumeDir = path.resolve("uploads/candidates/resumes");

fs.mkdirSync(resumeDir, { recursive: true });

const allowedMimeTypes = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const allowedExtensions = [".pdf", ".doc", ".docx"];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, resumeDir);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    cb(null, `${crypto.randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,

  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (
      !allowedExtensions.includes(extension) ||
      !allowedMimeTypes.includes(file.mimetype)
    ) {
      return cb(
        new Error("Only PDF, DOC and DOCX resume files are allowed.")
      );
    }

    cb(null, true);
  },
});

export const uploadCandidateResume = upload.single("resume");
