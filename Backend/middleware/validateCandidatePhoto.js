
import { fileTypeFromFile } from "file-type";
import fs from "fs/promises";
import path from "path";

const allowedTypes = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

export const validateCandidatePhoto = async (req, res, next) => {
  const file = req.file;

  if (!file) {
    return res.status(400).json({
      success: false,
      message: "Please select a profile photo.",
    });
  }

  try {
    const detectedType = await fileTypeFromFile(file.path);

    if (!detectedType) {
      throw new Error("Invalid or unsupported image file.");
    }

    const allowedExtensions = allowedTypes[detectedType.mime];

    if (!allowedExtensions) {
      throw new Error("Only JPG, JPEG, PNG and WEBP photos are allowed.");
    }

    if (file.mimetype !== detectedType.mime) {
      throw new Error("Photo content does not match its declared file type.");
    }

    const originalExtension = path
      .extname(file.originalname)
      .toLowerCase();

    if (!allowedExtensions.includes(originalExtension)) {
      throw new Error("Photo extension does not match its actual format.");
    }

    next();
  } catch (error) {
    try {
      await fs.unlink(file.path);
    } catch (cleanupError) {
      if (cleanupError.code !== "ENOENT") {
        console.error("Photo cleanup failed:", cleanupError.message);
      }
    }

    res.status(400).json({
      success: false,
      message: error.message || "Profile photo validation failed.",
    });
  }
};
