import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";

const screenshotDir = path.resolve("uploads/candidates/payment-screenshots");

fs.mkdirSync(screenshotDir, { recursive: true });

const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, screenshotDir);
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${extension}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (!allowedMimeTypes.includes(file.mimetype)) {
    return cb(
      new Error("Only JPG, JPEG, PNG and WEBP payment proofs are allowed.")
    );
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },
}).single("screenshot");

export const uploadPaymentScreenshot = (req, res, next) => {
  upload(req, res, (err) => {
    if (err) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "Payment proof must be 5MB or smaller."
          : err.message || "Payment proof upload failed.";

      return res.status(400).json({
        success: false,
        message,
      });
    }

    next();
  });
};
