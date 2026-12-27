import { createMemoryUpload } from "../config/multerMemory.js";

const upload = createMemoryUpload({
  allowedMimeTypes: [
    "image/jpeg",
    "image/png",
    "image/webp",
  ],
  maxFileSize: 2 * 1024 * 1024,
  maxFiles: 1,
});

export const uploadCandidatePhoto = upload.single("photo");