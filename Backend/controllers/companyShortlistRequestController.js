import {
  createCompanyShortlistRequest,
  getMyCompanyShortlistRequests,
} from "../services/companyShortlistRequestService.js";

// Company sends a shortlist request to HHS Admin
export const sendShortlistRequest = async (req, res, next) => {
  try {
    const { applicationId } = req.body || {};

    if (!applicationId) {
      return res.status(400).json({
        success: false,
        message: "Application ID is required.",
      });
    }

    const request = await createCompanyShortlistRequest(
      req.user.id,
      applicationId,
    );

    return res.status(201).json({
      success: true,
      message: "Shortlist request sent to HHS Admin successfully.",
      data: request,
    });
  } catch (error) {
    next(error);
  }
};

// Get shortlist requests submitted by the logged-in company
export const getMyShortlistRequests = async (req, res, next) => {
  try {
    const requests = await getMyCompanyShortlistRequests(req.user.id);

    return res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};
