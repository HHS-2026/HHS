import {
  createInternshipRequest,
  getMyInternshipRequests,
  getAdminInternshipRequests,
  approveInternshipRequest,
  rejectInternshipRequest,
  getMyInternships,
} from "../services/internshipService.js";

// Candidate submits internship request
export const requestInternship = async (req, res, next) => {
  try {
    const result = await createInternshipRequest(req.user.id);

    return res.status(201).json({
      success: true,
      message: result.message,
      data: {
        maxDurationDays: result.maxDurationDays,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Candidate views own internship requests
export const getCandidateInternshipRequests = async (
  req,
  res,
  next,
) => {
  try {
    const requests = await getMyInternshipRequests(req.user.id);

    return res.status(200).json({
      success: true,
      data: { requests },
    });
  } catch (error) {
    next(error);
  }
};

// Candidate views assigned internships
export const getCandidateInternships = async (req, res, next) => {
  try {
    const internships = await getMyInternships(req.user.id);

    return res.status(200).json({
      success: true,
      data: { internships },
    });
  } catch (error) {
    next(error);
  }
};

// Admin views internship requests
export const getInternshipRequestsForAdmin = async (
  req,
  res,
  next,
) => {
  try {
    const result = await getAdminInternshipRequests({
      page: req.query.page,
      limit: req.query.limit,
      status: req.query.status || "All",
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Admin approves and assigns internship
export const approveInternship = async (req, res, next) => {
  try {
    const result = await approveInternshipRequest(
      req.params.requestId,
      req.user.id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: "Internship approved and assigned successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Admin rejects internship request
export const rejectInternship = async (req, res, next) => {
  try {
    const result = await rejectInternshipRequest(
      req.params.requestId,
      req.user.id,
      req.body.message || "",
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      data: {
        request: result.request,
      },
    });
  } catch (error) {
    next(error);
  }
};