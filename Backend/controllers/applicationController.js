
import {
  submitJobApplication,
  getCandidateApplications,
  getCompanyApplications,
  updateCompanyApplicationStatus,
  updateCompanyApplicationFeedback,
} from "../services/applicationService.js";

// Candidate applies for a job
export const applyForJob = async (req, res, next) => {
  try {
    const application = await submitJobApplication(
      req.user.id,
      req.body.jobId,
      req.body.coverLetter
    );

    return res.status(201).json({
      success: true,
      message: "Application submitted successfully.",
      data: { application },
    });
  } catch (error) {
    next(error);
  }
};

// Candidate views own applications
export const getMyApplications = async (req, res, next) => {
  try {
    const applications = await getCandidateApplications(req.user.id);

    return res.status(200).json({
      success: true,
      results: applications.length,
      data: { applications },
    });
  } catch (error) {
    next(error);
  }
};

// Company views received applications
export const getReceivedApplications = async (req, res, next) => {
  try {
    const result = await getCompanyApplications(req.user.id, req.query);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Company updates application status
export const updateApplicationStatus = async (req, res, next) => {
  try {
    const application = await updateCompanyApplicationStatus(
      req.user.id,
      req.params.id,
      req.body.status
    );

    return res.status(200).json({
      success: true,
      message: "Application status updated successfully.",
      data: { application },
    });
  } catch (error) {
    next(error);
  }
};


// Company adds or updates feedback on an application
export const updateApplicationFeedback = async (req, res, next) => {
  try {
    const application = await updateCompanyApplicationFeedback(
      req.user.id,
      req.params.id,
      req.body.message
    );

    return res.status(200).json({
      success: true,
      message: "Application feedback saved successfully.",
      data: { application },
    });
  } catch (error) {
    next(error);
  }
};
