
import {
  createMockInterviewRequest as createRequest,
  getMyMockInterviews as getMyInterviews,
  respondToMockInterview as respondToInterview,
  getMockInterviewRequests as getRequests,
  reviewMockInterviewRequest as reviewRequest,
  getAllMockInterviews as getAllInterviews,
  updateMockInterview as updateInterview,
  submitMockInterviewFeedback as submitFeedback,
} from "../services/mockInterviewService.js";

// Candidate: submit request
export const createMockInterviewRequest = async (req, res, next) => {
  try {
    const request = await createRequest(
      req.user.id,
      req.body.requestMessage
    );

    return res.status(201).json({
      success: true,
      message: "Mock interview request submitted successfully.",
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

// Candidate: interview history
export const getMyMockInterviews = async (req, res, next) => {
  try {
    const interviews = await getMyInterviews(req.user.id);

    return res.status(200).json({
      success: true,
      data: interviews,
    });
  } catch (error) {
    next(error);
  }
};

// Candidate: accept, decline or request rescheduling
export const respondToMockInterview = async (req, res, next) => {
  try {
    const interview = await respondToInterview(
      req.user.id,
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Mock interview response submitted successfully.",
      data: interview,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: get requests
export const getMockInterviewRequests = async (req, res, next) => {
  try {
    const requests = await getRequests(
      req.query.status || "Pending"
    );

    return res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: approve or reject request
export const reviewMockInterviewRequest = async (req, res, next) => {
  try {
    const interview = await reviewRequest(
      req.params.id,
      req.user.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Mock interview request reviewed successfully.",
      data: interview,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: all interviews
export const getAllMockInterviews = async (req, res, next) => {
  try {
    const interviews = await getAllInterviews(
      req.query.status || "All"
    );

    return res.status(200).json({
      success: true,
      data: interviews,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: update, reschedule, complete or cancel
export const updateMockInterview = async (req, res, next) => {
  try {
    const interview = await updateInterview(
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Mock interview updated successfully.",
      data: interview,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: submit feedback
export const submitMockInterviewFeedback = async (req, res, next) => {
  try {
    const interview = await submitFeedback(
      req.params.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Mock interview feedback submitted successfully.",
      data: interview,
    });
  } catch (error) {
    next(error);
  }
};
