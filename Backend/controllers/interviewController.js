
import {
  scheduleInterview,
  getCompanyInterviews,
  getCandidateInterviews,
  respondToInterview,
  updateCompanyInterview,
} from "../services/interviewService.js";

// Company schedules an interview
export const createInterview = async (req, res, next) => {
  try {
    const interview = await scheduleInterview(
      req.user.id,
      req.params.applicationId,
      req.body
    );

    return res.status(201).json({
      success: true,
      message: "Interview scheduled successfully.",
      data: { interview },
    });
  } catch (error) {
    next(error);
  }
};

// Company views its scheduled interviews
export const getMyCompanyInterviews = async (req, res, next) => {
  try {
    const interviews = await getCompanyInterviews(req.user.id);

    return res.status(200).json({
      success: true,
      results: interviews.length,
      data: { interviews },
    });
  } catch (error) {
    next(error);
  }
};

// Candidate views interview invitations
export const getMyCandidateInterviews = async (req, res, next) => {
  try {
    const interviews = await getCandidateInterviews(req.user.id);

    return res.status(200).json({
      success: true,
      results: interviews.length,
      data: { interviews },
    });
  } catch (error) {
    next(error);
  }
};

// Candidate responds to an invitation
export const respondToInterviewInvitation = async (
  req,
  res,
  next
) => {
  try {
    const interview = await respondToInterview(
      req.user.id,
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Interview response submitted successfully.",
      data: { interview },
    });
  } catch (error) {
    next(error);
  }
};

// Company updates an interview
export const updateInterview = async (req, res, next) => {
  try {
    const interview = await updateCompanyInterview(
      req.user.id,
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Interview updated successfully.",
      data: { interview },
    });
  } catch (error) {
    next(error);
  }
};
