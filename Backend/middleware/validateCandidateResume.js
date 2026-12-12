
import { fileTypeFromFile } from "file-type";
import fs from "fs/promises";
import path from "path";

const allowedTypes = {
  "application/pdf": [".pdf"],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
};

export const validateCandidateResume = async (req, res, next) => {
  const file = req.file;

  if (!file) {
    return res.status(400).json({
      success: false,
      message: "Please select a resume file.",
    });
  }

  try {
    const detectedType = await fileTypeFromFile(file.path);

    if (!detectedType) {
      throw new Error("Invalid or unsupported resume file.");
    }

    const allowedExtensions = allowedTypes[detectedType.mime];

    if (!allowedExtensions) {
      throw new Error("Only PDF, DOC and DOCX files are allowed.");
    }

    if (file.mimetype !== detectedType.mime) {
      throw new Error(
        "Resume content does not match its declared file type."
      );
    }

    const originalExtension = path
      .extname(file.originalname)
      .toLowerCase();

    if (!allowedExtensions.includes(originalExtension)) {
      throw new Error(
        "Resume extension does not match its actual format."
      );
    }

    next();
  } catch (error) {
    try {
      await fs.unlink(file.path);
    } catch (cleanupError) {
      if (cleanupError.code !== "ENOENT") {
        console.error(
          "Resume cleanup failed:",
          cleanupError.message
        );
      }
    }

    return res.status(400).json({
      success: false,
      message: error.message || "Resume validation failed.",
    });
  }
};
