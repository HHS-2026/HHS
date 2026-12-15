import mongoose from "mongoose";

import Plan, { PLAN_TYPES } from "../models/Plan.js";
import { validatePlanPayload } from "../validators/planValidator.js";

// /api/plans (Public)
export const getPlans = async (req, res, next) => {
  try {
    const filter = {
      isActive: true,
    };

    if (req.query.type && req.query.type !== "All") {
      if (!PLAN_TYPES.includes(req.query.type)) {
        return res.status(400).json({
          success: false,
          message: "Invalid plan type filter.",
        });
      }

      filter.type = req.query.type;
    }

    const plans = await Plan.find(filter)
      .select(
        "type title detail price currency billingInterval features isActive createdAt"
      )
      .sort({ createdAt: 1, _id: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "Plans fetched successfully.",
      data: plans,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/plans
export const getAllPlans = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.type && req.query.type !== "All") {
      if (!PLAN_TYPES.includes(req.query.type)) {
        return res.status(400).json({
          success: false,
          message: "Invalid plan type filter.",
        });
      }
      filter.type = req.query.type;
    }

    if (req.query.search?.trim()) {
      const safeSearch = req.query.search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { detail: { $regex: safeSearch, $options: "i" } },
        { type: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const [plans, totalPlans, candidatePlans, companyPlans] = await Promise.all([
      Plan.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Plan.countDocuments(filter),
      Plan.countDocuments({ ...filter, type: "Candidate" }),
      Plan.countDocuments({ ...filter, type: "Companies" }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Plans fetched successfully.",
      data: plans,
      pagination: {
        total: totalPlans,
        page,
        limit,
        totalPages: Math.ceil(totalPlans / limit),
      },
      stats: {
        totalPlans,
        candidatePlans,
        companyPlans,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/plans/:id
export const getPlanById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan ID.",
      });
    }

    const plan = await Plan.findById(id).lean();

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: "Plan not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: plan,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/plans
export const createPlan = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required to create a plan.",
      });
    }

    const { errors, data } = validatePlanPayload(req.body);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const plan = await Plan.create({
      ...data,
      createdBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Plan created successfully.",
      data: plan,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/plans/:id
export const updatePlan = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan ID.",
      });
    }

    const { errors, data } = validatePlanPayload(req.body);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const updatedPlan = await Plan.findByIdAndUpdate(
      id,
      { $set: data },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!updatedPlan) {
      return res.status(404).json({
        success: false,
        message: "Plan not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Plan updated successfully.",
      data: updatedPlan,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/plans/:id
export const deletePlan = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan ID.",
      });
    }

    const deletedPlan = await Plan.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!deletedPlan) {
      return res.status(404).json({
        success: false,
        message: "Plan not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Plan deactivated successfully.",
      data: deletedPlan,
    });
  } catch (error) {
    next(error);
  }
};
