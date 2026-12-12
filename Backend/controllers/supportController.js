
import SupportTicket from "../models/SupportTicket.js";
import Candidate from "../models/Candidate.js";

// POST: Candidate creates a support ticket
export const createSupportTicket = async (req, res, next) => {
  try {
    const { subject, category, description, priority } = req.body;

    // Validate required fields
    if (!subject?.trim() || !category || !description?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Subject, category and description are required.",
      });
    }

    if (subject.trim().length > 150) {
      return res.status(400).json({
        success: false,
        message: "Subject cannot exceed 150 characters.",
      });
    }

    if (description.trim().length > 3000) {
      return res.status(400).json({
        success: false,
        message: "Description cannot exceed 3000 characters.",
      });
    }

    const allowedCategories = [
      "Account",
      "Profile",
      "Resume",
      "Projects",
      "Messages",
      "Subscription",
      "Technical Issue",
      "Other",
    ];

    if (!allowedCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid support category.",
      });
    }

    if (
      priority !== undefined &&
      !["Normal", "High"].includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket priority.",
      });
    }

    // Find logged-in candidate
    const candidate = await Candidate.findOne({
      user: req.user.id,
    });

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found.",
      });
    }

    // Create support ticket
    const ticket = await SupportTicket.create({
      candidate: candidate._id,
      subject: subject.trim(),
      category,
      description: description.trim(),
      priority: priority || "Normal",
    });

    return res.status(201).json({
      success: true,
      message: "Your support request has been submitted successfully.",
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};


// GET: Candidate views their own support tickets
export const getMySupportTickets = async (req, res, next) => {
  try {
    const candidate = await Candidate.findOne({
      user: req.user.id,
    }).select("_id");

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found.",
      });
    }

    const tickets = await SupportTicket.find({
      candidate: candidate._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tickets.length,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};
