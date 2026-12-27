
import multer from "multer";

export const createMemoryUpload = ({
  allowedMimeTypes,
  maxFileSize,
  maxFiles = 1,
}) => {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxFileSize,
      files: maxFiles,
    },
    fileFilter: (req, file, cb) => {
      if (!allowedMimeTypes.includes(file.mimetype)) {
        return cb(new Error("File type is not allowed."));
      }

      cb(null, true);
    },
  });
};
