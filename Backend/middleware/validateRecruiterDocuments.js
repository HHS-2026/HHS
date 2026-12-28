
import path from "path";
import { fileTypeFromBuffer } from "file-type";

const allowedTypes = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
};

export const validateRecruiterDocuments = async (
  req,
  res,
  next
) => {
  const files = Object.values(req.files || {}).flat();

  try {
    for (const file of files) {
      const detectedType = await fileTypeFromBuffer(file.buffer);

      if (!detectedType) {
        throw new Error("Invalid or unsupported document.");
      }

      const allowedExtensions = allowedTypes[detectedType.mime];

      if (
        !allowedExtensions ||
        !allowedExtensions.includes(
          path.extname(file.originalname).toLowerCase()
        ) ||
        file.mimetype !== detectedType.mime
      ) {
        throw new Error(
          "Invalid document format. Only PDF, JPG, JPEG and PNG are allowed."
        );
      }
    }

    next();
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Recruiter document validation failed.",
    });
  }
};
