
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

export const uploadCompanyDocuments = upload.fields([
  { name: "evidenceFile", maxCount: 1 },
  { name: "applicantIdentityEvidence", maxCount: 1 },
]);
