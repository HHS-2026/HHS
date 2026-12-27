import { fileTypeFromBuffer } from "file-type";
import path from "path";

const allowedImageTypes = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

const MAX_ZIP_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

const isEmptyZipSignature = (buffer) => {
  if (!buffer || buffer.length < 4) return false;
  return (
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x05 &&
    buffer[3] === 0x06
  );
};

export const validateProjectSubmission = async (req, res, next) => {
  try {
    const zipFile = req.files?.sourceCodeZip?.[0];
    const imageFiles = req.files?.images || [];

    if (zipFile) {
      if (zipFile.size > MAX_ZIP_SIZE) {
        throw new Error("Source code ZIP file must be 10MB or smaller.");
      }

      const ext = path.extname(zipFile.originalname).toLowerCase();
      if (ext !== ".zip") {
        throw new Error("Only .zip files are allowed for source code.");
      }

      const detected = await fileTypeFromBuffer(zipFile.buffer);
      const isValidZip =
        detected?.mime === "application/zip" ||
        (!detected && isEmptyZipSignature(zipFile.buffer));

      if (!isValidZip) {
        throw new Error("Invalid ZIP archive file.");
      }
    }

    for (const img of imageFiles) {
      if (img.size > MAX_IMAGE_SIZE) {
        throw new Error("Each image must be 5MB or smaller.");
      }

      const detected = await fileTypeFromBuffer(img.buffer);
      const allowedExtensions = detected
        ? allowedImageTypes[detected.mime]
        : null;
      const originalExtension = path.extname(img.originalname).toLowerCase();

      if (
        !detected ||
        !allowedExtensions ||
        img.mimetype !== detected.mime ||
        !allowedExtensions.includes(originalExtension)
      ) {
        throw new Error("Only valid JPG, JPEG, PNG and WEBP images are allowed.");
      }
    }

    next();
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Project submission file validation failed.",
    });
  }
};
