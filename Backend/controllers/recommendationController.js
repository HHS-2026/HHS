
import {
  createCompanyRecommendation,
  getCandidateRecommendations,
  getCompanyRecommendations,
  respondToRecommendation,
  updateRecommendationVisibility,
  removeCandidateRecommendation,
  getPublicCandidateRecommendations,
} from "../services/recommendationService.js";

// Company creates a recommendation
export const createRecommendation = async (req, res, next) => {
  try {
    const recommendation = await createCompanyRecommendation(
      req.user.id,
      req.body.applicationId,
      req.body.message,
      req.body.relationship,
      req.body.workConfirmed
    );

    return res.status(201).json({
      success: true,
      message: "Recommendation submitted successfully. Waiting for candidate approval.",
      data: { recommendation },
    });
  } catch (error) {
    next(error);
  }
};

// Candidate gets their recommendations
export const getMyRecommendations = async (req, res, next) => {
  try {
    const recommendations = await getCandidateRecommendations(
      req.user.id
    );

    return res.status(200).json({
      success: true,
      data: { recommendations },
    });
  } catch (error) {
    next(error);
  }
};

// Company gets recommendations submitted by them
export const getSentRecommendations = async (req, res, next) => {
  try {
    const recommendations = await getCompanyRecommendations(
      req.user.id
    );

    return res.status(200).json({
      success: true,
      data: { recommendations },
    });
  } catch (error) {
    next(error);
  }
};

// Candidate approves or rejects a recommendation
export const respondRecommendation = async (req, res, next) => {
  try {
    const recommendation = await respondToRecommendation(
      req.user.id,
      req.params.id,
      req.body.decision
    );

    return res.status(200).json({
      success: true,
      message: `Recommendation ${req.body.decision.toLowerCase()} successfully.`,
      data: { recommendation },
    });
  } catch (error) {
    next(error);
  }
};

// Candidate hides or restores a recommendation
export const changeRecommendationVisibility = async (
  req,
  res,
  next
) => {
  try {
    const recommendation = await updateRecommendationVisibility(
      req.user.id,
      req.params.id,
      req.body.isPublic
    );

    return res.status(200).json({
      success: true,
      message: "Recommendation visibility updated successfully.",
      data: { recommendation },
    });
  } catch (error) {
    next(error);
  }
};

// Candidate removes a recommendation
export const removeRecommendation = async (req, res, next) => {
  try {
    const recommendation = await removeCandidateRecommendation(
      req.user.id,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: "Recommendation removed successfully.",
      data: { recommendation },
    });
  } catch (error) {
    next(error);
  }
};

// Public profile recommendations
export const getPublicRecommendations = async (req, res, next) => {
  try {
    const recommendations = await getPublicCandidateRecommendations(
      req.params.candidateId
    );

    return res.status(200).json({
      success: true,
      data: { recommendations },
    });
  } catch (error) {
    next(error);
  }
};
