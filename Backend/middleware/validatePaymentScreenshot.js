
import { fileTypeFromBuffer } from "file-type";
import path from "path";

const allowedTypes = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

export const validatePaymentScreenshot = async (req, res, next) => {
  const file = req.file;

  if (!file) {
    return res.status(400).json({
      success: false,
      message: "Please upload a payment proof.",
    });
  }

  try {
    const detectedType = await fileTypeFromBuffer(file.buffer);

    if (!detectedType) {
      throw new Error("Invalid or unsupported image file.");
    }

    const allowedExtensions = allowedTypes[detectedType.mime];

    if (!allowedExtensions) {
      throw new Error(
        "Only JPG, JPEG, PNG and WEBP payment proofs are allowed."
      );
    }

    if (file.mimetype !== detectedType.mime) {
      throw new Error(
        "Payment proof content does not match its declared file type."
      );
    }

    const originalExtension = path
      .extname(file.originalname)
      .toLowerCase();

    if (!allowedExtensions.includes(originalExtension)) {
      throw new Error(
        "Payment proof extension does not match its actual format."
      );
    }

    next();
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Payment proof validation failed.",
    });
  }
};
