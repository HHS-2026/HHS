
import {
  createCompanyInterviewRequest,
  getMyCompanyInterviewRequests
} from "../services/companyInterviewRequestService.js";

// Company requests Admin to conduct an interview
export const requestAdminInterview = async (req, res, next) => {
  try {
    const request = await createCompanyInterviewRequest(
      req.user.id,
      req.body.applicationId,
    );

    return res.status(201).json({
      success: true,
      message: "Interview request sent to HHS Admin successfully.",
      data: {
        request,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get interview requests submitted by the logged-in company
export const getMyInterviewRequests = async (req, res, next) => {
  try {
    const result = await getMyCompanyInterviewRequests(
      req.user.id,
      {
        status: req.query.status || "All",
        page: req.query.page || 1,
        limit: req.query.limit || 50,
      }
    );

    return res.status(200).json({
      success: true,
      data: result.requests,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};