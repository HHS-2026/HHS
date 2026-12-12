
import {
  createCompanyJob,
  getCompanyJobs,
  updateCompanyJob,
  publishCompanyJob,
  closeCompanyJob,
   getPublishedJobs,
  getPublishedJobById,
} from "../services/jobService.js";

// Create a job for logged-in company
export const createJob = async (req, res, next) => {
  try {
    const job = await createCompanyJob(req.user.id, req.body);

    return res.status(201).json({
      success: true,
      message:
        job.status === "Published"
          ? "Job published successfully."
          : "Job saved as draft successfully.",
      data: { job },
    });
  } catch (error) {
    next(error);
  }
};

// Get logged-in company's jobs
export const getMyJobs = async (req, res, next) => {
  try {
    const jobs = await getCompanyJobs(req.user.id);

    return res.status(200).json({
      success: true,
      results: jobs.length,
      data: { jobs },
    });
  } catch (error) {
    next(error);
  }
};

// Update an existing job
export const updateJob = async (req, res, next) => {
  try {
    const job = await updateCompanyJob(
      req.user.id,
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Job updated successfully.",
      data: { job },
    });
  } catch (error) {
    next(error);
  }
};

// Publish a draft job
export const publishJob = async (req, res, next) => {
  try {
    const job = await publishCompanyJob(
      req.user.id,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: "Job published successfully.",
      data: { job },
    });
  } catch (error) {
    next(error);
  }
};

// Close a published job
export const closeJob = async (req, res, next) => {
  try {
    const job = await closeCompanyJob(
      req.user.id,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: "Job closed successfully.",
      data: { job },
    });
  } catch (error) {
    next(error);
  }
};

// Get published jobs for candidates
export const getCandidateJobs = async (req, res, next) => {
  try {
    const result = await getPublishedJobs(req.query);

    return res.status(200).json({
      success: true,
      message: "Jobs fetched successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Get single published job details
export const getCandidateJobDetails = async (req, res, next) => {
  try {
    const job = await getPublishedJobById(req.params.id);

    return res.status(200).json({
      success: true,
      data: { job },
    });
  } catch (error) {
    next(error);
  }
};
