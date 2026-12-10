import { fileTypeFromFile } from "file-type";
import fs from "fs/promises";
import path from "path";

const allowedImageTypes = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

const MAX_ZIP_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

const cleanupUploadedFiles = async (filesObj) => {
  const allFiles = Object.values(filesObj || {}).flat();
  await Promise.all(
    allFiles.map((file) =>
      file?.path ? fs.unlink(file.path).catch(() => {}) : Promise.resolve()
    )
  );
};

const isEmptyZipSignature = async (filePath) => {
  let handle;
  try {
    handle = await fs.open(filePath, "r");
    const buffer = Buffer.alloc(4);
    const { bytesRead } = await handle.read(buffer, 0, 4, 0);
    if (bytesRead < 4) return false;
    return (
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x05 &&
      buffer[3] === 0x06
    );
  } catch {
    return false;
  } finally {
    await handle?.close().catch(() => {});
  }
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

      const detected = await fileTypeFromFile(zipFile.path);
      const isValidZip =
        detected?.mime === "application/zip" ||
        (!detected && (await isEmptyZipSignature(zipFile.path)));

      if (!isValidZip) {
        throw new Error("Invalid ZIP archive file.");
      }
    }

    for (const img of imageFiles) {
      if (img.size > MAX_IMAGE_SIZE) {
        throw new Error("Each image must be 5MB or smaller.");
      }

      const detected = await fileTypeFromFile(img.path);
      const allowedExtensions = detected ? allowedImageTypes[detected.mime] : null;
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
    await cleanupUploadedFiles(req.files);

    return res.status(400).json({
      success: false,
      message: error.message || "Project submission file validation failed.",
    });
  }
};
