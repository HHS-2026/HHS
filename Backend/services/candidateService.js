
import Candidate from "../models/Candidate.js";

const allowedProfileFields = [
  "firstName",
  "lastName",
  "phone",
  "contactEmail",
  "photo",
  "headline",
  "bio",
  "targetRole",
  "customRole",
  "preferredRoles",
  "location",
  "links",
  "skills",
  "experience",
  "education",
  "languages",
  "availability",
  "workPreference",
  "totalExperienceYears",
  "expectedSalary",
];

const pickProfileFields = (data) => {
  const profileData = {};

  for (const field of allowedProfileFields) {
    if (Object.hasOwn(data, field)) {
      profileData[field] = data[field];
    }
  }

  return profileData;
};

// GET CANDIDATE PROFILE
export const getCandidateProfileByUserId = async (userId) => {
  const candidate = await Candidate.findOne({ user: userId })
    .populate("user", "email");

  if (!candidate) return null;

  const data = candidate.toObject();

  data.accountEmail = data.user?.email || "";

  // Keep the original user ID in the response.
  data.user = candidate.user?._id || candidate.user;

  return data;
};

// SAVE / UPDATE CANDIDATE PROFILE
export const saveCandidateProfile = async (userId, data) => {
  const profileData = pickProfileFields(data);

  return Candidate.findOneAndUpdate(
    { user: userId },
    { $set: profileData },
    {
      returnDocument: "after",
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );
};

// PUBLISH CANDIDATE PROFILE
export const publishCandidateProfile = async (userId) => {
  const candidate = await Candidate.findOne({ user: userId });

  if (!candidate) {
    return {
      candidate: null,
      errors: [],
    };
  }

  const errors = [];

  // Personal information
  if (!candidate.firstName?.trim()) {
    errors.push("First name is required.");
  }

  if (!candidate.lastName?.trim()) {
    errors.push("Last name is required.");
  }

  // Professional information
  if (!candidate.targetRole?.trim()) {
    errors.push("Please select your professional role.");
  }

  if (!candidate.headline?.trim()) {
    errors.push("Professional headline is required.");
  }

  if (!candidate.bio?.trim() || candidate.bio.trim().length <= 20) {
    errors.push("Bio must contain more than 20 characters.");
  }

  // Skills
  if (!Array.isArray(candidate.skills) || candidate.skills.length < 3) {
    errors.push("Add at least 3 skills before publishing.");
  }

  if (errors.length > 0) {
    return {
      candidate,
      errors,
    };
  }

  const publishedCandidate = await Candidate.findOneAndUpdate(
    { user: userId },
    {
      $set: {
        profileStatus: "Published",
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  return {
    candidate: publishedCandidate,
    errors: [],
  };
};