
import CandidateProject from "../models/CandidateProject.js";
import Candidate from "../models/Candidate.js";

// Get candidate's projects
export const getMyProjects = async (req, res, next) => {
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

    const projects = await CandidateProject.find({
      candidate: candidate._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: projects,
    });
  } catch (error) {
    next(error);
  }
};

// Create project
export const createMyProject = async (req, res, next) => {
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

    const {
      title,
      description,
      technologies,
      githubUrl,
      liveDemoUrl,
      image,
      role,
      completionDate,
      status,
      featured,
    } = req.body;

    const project = await CandidateProject.create({
      candidate: candidate._id,
      title,
      description,
      technologies,
      githubUrl,
      liveDemoUrl,
      image,
      role,
      completionDate,
      status,
      featured,
    });

    return res.status(201).json({
      success: true,
      message: "Project added successfully.",
      data: project,
    });
  } catch (error) {
    next(error);
  }
};

// Update project
export const updateMyProject = async (req, res, next) => {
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

    const allowedFields = [
      "title",
      "description",
      "technologies",
      "githubUrl",
      "liveDemoUrl",
      "image",
      "role",
      "completionDate",
      "status",
      "featured",
    ];

    const updateData = {};

    allowedFields.forEach((field) => {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updateData[field] = req.body[field];
      }
    });

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid project fields provided.",
      });
    }

    const project = await CandidateProject.findOneAndUpdate(
      {
        _id: req.params.id,
        candidate: candidate._id,
      },
      { $set: updateData },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Project updated successfully.",
      data: project,
    });
  } catch (error) {
    next(error);
  }
};

// Delete project
export const deleteMyProject = async (req, res, next) => {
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

    const project = await CandidateProject.findOneAndDelete({
      _id: req.params.id,
      candidate: candidate._id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Project deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};
