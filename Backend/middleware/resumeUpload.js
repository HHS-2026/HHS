
import { createMemoryUpload } from "../config/multerMemory.js";

const upload = createMemoryUpload({
  allowedMimeTypes: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  maxFileSize: 10 * 1024 * 1024,
  maxFiles: 1,
});

export const uploadCandidateResume = upload.single("resume");
