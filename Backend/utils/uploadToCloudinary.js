import { v2 as cloudinary } from "cloudinary";
import { Readable } from "stream";

const uploadToCloudinary = (file, options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder || "hhs",
        resource_type: options.resourceType || "auto",
        ...options,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      },
    );

    Readable.from(file.buffer).pipe(uploadStream);
  });
};

export default uploadToCloudinary;