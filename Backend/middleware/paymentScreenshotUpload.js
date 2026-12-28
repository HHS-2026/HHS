
import { createMemoryUpload } from "../config/multerMemory.js";

const upload = createMemoryUpload({
  allowedMimeTypes: [
    "image/jpeg",
    "image/png",
    "image/webp",
  ],
  maxFileSize: 5 * 1024 * 1024,
  maxFiles: 1,
});

const uploadScreenshot = upload.single("screenshot");

export const uploadPaymentScreenshot = (req, res, next) => {
  uploadScreenshot(req, res, (err) => {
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
