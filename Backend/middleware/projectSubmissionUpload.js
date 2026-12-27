
import multer from "multer";
import { createMemoryUpload } from "../config/multerMemory.js";

const allowedImageMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const upload = createMemoryUpload({
  allowedMimeTypes: [
    ...allowedImageMimeTypes,
    "application/zip",
    "application/x-zip-compressed",
  ],
  maxFileSize: 10 * 1024 * 1024,
  maxFiles: 11,
});

const uploadFields = upload.fields([
  { name: "sourceCodeZip", maxCount: 1 },
  { name: "images", maxCount: 10 },
]);

export const uploadProjectSubmission = (req, res, next) => {
  uploadFields(req, res, (err) => {
    if (err) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "Each uploaded file must be 10MB or smaller."
          : err.message || "File upload failed.";

      return res.status(400).json({
        success: false,
        message,
      });
    }

    // ZIP extension validation
    const zipFile = req.files?.sourceCodeZip?.[0];

    if (
      zipFile &&
      !zipFile.originalname.toLowerCase().endsWith(".zip")
    ) {
      return res.status(400).json({
        success: false,
        message: "Only .zip files are allowed for source code.",
      });
    }

    // Image MIME validation
    const images = req.files?.images || [];

    const invalidImage = images.some(
      (file) => !allowedImageMimeTypes.includes(file.mimetype)
    );

    if (invalidImage) {
      return res.status(400).json({
        success: false,
        message: "Only JPG, JPEG, PNG and WEBP images are allowed.",
      });
    }

    next();
  });
};
