import mongoose from "mongoose";

import Project, {
  PROJECT_LEVELS,
  PROJECT_TYPES,
} from "../models/Project.js";
import Candidate from "../models/Candidate.js";
import { validateProjectPayload } from "../validators/projectValidator.js";

// GET /api/admin/projects
export const getAllProjects = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.level && req.query.level !== "All") {
      if (!PROJECT_LEVELS.includes(req.query.level)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project level filter.",
        });
      }
      filter.level = req.query.level;
    }

    if (req.query.type && req.query.type !== "All") {
      if (!PROJECT_TYPES.includes(req.query.type)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project type filter.",
        });
      }
      filter.type = req.query.type;
    }

    if (req.query.excludeCandidateId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.excludeCandidateId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid candidate ID filter.",
        });
      }

      const candidate = await Candidate.findById(req.query.excludeCandidateId)
        .select("assignedProject assignedProjects")
        .lean();

      const excludedIds = [];
      if (candidate?.assignedProject) {
        excludedIds.push(candidate.assignedProject);
      }
      if (Array.isArray(candidate?.assignedProjects)) {
        for (const item of candidate.assignedProjects) {
          if (item?.project) {
            excludedIds.push(item.project);
          }
        }
      }

      if (excludedIds.length > 0) {
        filter._id = { $nin: excludedIds };
      }
    }

    if (req.query.search?.trim()) {
      const safeSearch = req.query.search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
        { features: { $regex: safeSearch, $options: "i" } },
        { level: { $regex: safeSearch, $options: "i" } },
        { type: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const [
      projects,
      totalProjects,
      juniorProjects,
      intermediateProjects,
      seniorProjects,
    ] = await Promise.all([
      Project.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Project.countDocuments(filter),
      Project.countDocuments({ ...filter, level: "Junior" }),
      Project.countDocuments({ ...filter, level: "Intermediate" }),
      Project.countDocuments({ ...filter, level: "Senior" }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Projects fetched successfully.",
      data: projects,
      pagination: {
        total: totalProjects,
        page,
        limit,
        totalPages: Math.ceil(totalProjects / limit),
      },
      stats: {
        totalProjects,
        juniorProjects,
        intermediateProjects,
        seniorProjects,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/projects/:id
export const getProjectById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const project = await Project.findById(id).lean();

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: project,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/projects
export const createProject = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required to create a project.",
      });
    }

    const { errors, data } = validateProjectPayload(req.body);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const project = await Project.create({
      ...data,
      createdBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Project created successfully.",
      data: project,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/projects/:id
export const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const { errors, data } = validateProjectPayload(req.body);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const updatedProject = await Project.findByIdAndUpdate(
      id,
      { $set: data, $unset: { subType: "" } },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!updatedProject) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Project updated successfully.",
      data: updatedProject,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/projects/:id
export const deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const deletedProject = await Project.findByIdAndDelete(id);

    if (!deletedProject) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Project deleted successfully.",
      data: deletedProject,
    });
  } catch (error) {
    next(error);
  }
};
