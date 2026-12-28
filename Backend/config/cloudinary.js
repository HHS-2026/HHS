import "dotenv/config";
import { v2 as cloudinary } from "cloudinary";
import stream from "stream";

let isConfigured = false;

const ensureCloudinaryConfigured = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    const error = new Error(
      "Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Backend/.env.",
    );
    error.statusCode = 500;
    throw error;
  }

  if (!isConfigured) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    isConfigured = true;
  }

  return cloudinary;
};

export const uploadBufferToCloudinary = (buffer, options = {}) => {
  const client = ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = client.uploader.upload_stream(
      {
        resource_type: "auto",
        ...options,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      },
    );

    const readable = new stream.PassThrough();
    readable.end(buffer);
    readable.pipe(uploadStream);
  });
};

export const deleteFromCloudinary = async (
  publicId,
  resourceType = "image",
) => {
  if (!publicId) return;

  try {
    const client = ensureCloudinaryConfigured();
    await client.uploader.destroy(publicId, { resource_type: resourceType });
  } catch {
    // Ignore cleanup errors for missing/already-deleted assets
  }
};

ensureCloudinaryConfigured();
export default cloudinary;
