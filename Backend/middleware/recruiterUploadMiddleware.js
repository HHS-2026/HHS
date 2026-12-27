
import { createMemoryUpload } from "../config/multerMemory.js";

const upload = createMemoryUpload({
  allowedMimeTypes: [
    "application/pdf",
    "image/jpeg",
    "image/png",
  ],
  maxFileSize: 5 * 1024 * 1024,
  maxFiles: 2,
});

export const uploadRecruiterDocuments = upload.fields([
  { name: "affiliationProof", maxCount: 1 },
  { name: "identityEvidence", maxCount: 1 },
]);
