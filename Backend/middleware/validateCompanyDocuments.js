
import { fileTypeFromBuffer } from "file-type";
import path from "path";

const allowedTypes = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
};

export const validateCompanyDocuments = async (req, res, next) => {
  try {
    const files = req.files || {};
    const allFiles = Object.values(files).flat();

    for (const file of allFiles) {
      const detectedType = await fileTypeFromBuffer(file.buffer);

      if (!detectedType) {
        const error = new Error("Invalid or unsupported document file.");
        error.statusCode = 400;
        throw error;
      }

      const allowedExtensions = allowedTypes[detectedType.mime];

      if (!allowedExtensions) {
        const error = new Error(
          "Only PDF, JPG, JPEG and PNG documents are allowed."
        );
        error.statusCode = 400;
        throw error;
      }

      if (file.mimetype !== detectedType.mime) {
        const error = new Error(
          "Document content does not match its declared file type."
        );
        error.statusCode = 400;
        throw error;
      }

      const originalExtension = path
        .extname(file.originalname)
        .toLowerCase();

      if (!allowedExtensions.includes(originalExtension)) {
        const error = new Error(
          "Document extension does not match its actual format."
        );
        error.statusCode = 400;
        throw error;
      }
    }

    next();
  } catch (error) {
    error.statusCode = error.statusCode || 400;
    next(error);
  }
};
