import mongoose from "mongoose";

import Candidate from "../models/Candidate.js";
import { generateCandidateAiAnalysis } from "../services/aiAnalysisService.js";

// POST /api/admin/candidates/:id/ai-analysis
export const analyzeCandidateProfile = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid candidate ID.",
      });
    }

    const candidate = await Candidate.findById(id)
      .populate("assignedProject", "name level type")
      .populate("assignedProjects.project", "name level type")
      .lean();

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate not found.",
      });
    }

    const result = await generateCandidateAiAnalysis(candidate);

    return res.status(200).json({
      success: true,
      message: "AI analysis generated successfully.",
      data: result,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};
