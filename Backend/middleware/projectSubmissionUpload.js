import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";

const uploadRoot = path.resolve("uploads/candidates/project-submissions");
const zipsDir = path.join(uploadRoot, "zips");
const imagesDir = path.join(uploadRoot, "images");

fs.mkdirSync(zipsDir, { recursive: true });
fs.mkdirSync(imagesDir, { recursive: true });

const allowedImageMimeTypes = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB max

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === "sourceCodeZip") {
      return cb(null, zipsDir);
    }

    if (file.fieldname === "images") {
      return cb(null, imagesDir);
    }

    return cb(new Error("Invalid upload field."));
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${extension}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (file.fieldname === "sourceCodeZip") {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== ".zip") {
      return cb(new Error("Only .zip files are allowed for source code."));
    }
    return cb(null, true);
  }

  if (file.fieldname === "images") {
    if (!allowedImageMimeTypes.includes(file.mimetype)) {
      return cb(
        new Error("Only JPG, JPEG, PNG and WEBP images are allowed.")
      );
    }
    return cb(null, true);
  }

  return cb(new Error("Invalid upload field."));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 11,
  },
}).fields([
  { name: "sourceCodeZip", maxCount: 1 },
  { name: "images", maxCount: 10 },
]);

export const uploadProjectSubmission = (req, res, next) => {
  upload(req, res, (err) => {
    if (err) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? err.field === "images"
            ? "Each image must be 5MB or smaller."
            : "Source code ZIP file must be 10MB or smaller."
          : err.message || "File upload failed.";

      return res.status(400).json({
        success: false,
        message,
      });
    }

    next();
  });
};
