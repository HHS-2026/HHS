
import mongoose from "mongoose";

const candidateProjectSchema = new mongoose.Schema(
  {
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: [true, "Project title is required."],
      trim: true,
      maxlength: 120,
    },

    description: {
      type: String,
      required: [true, "Project description is required."],
      trim: true,
      maxlength: 2000,
    },

    technologies: {
      type: [String],
      default: [],
    },

    githubUrl: {
      type: String,
      trim: true,
      default: "",
    },

    liveDemoUrl: {
      type: String,
      trim: true,
      default: "",
    },

    image: {
      type: String,
      default: "",
    },

    role: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    completionDate: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ["Completed", "In Progress"],
      default: "Completed",
    },

    featured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

candidateProjectSchema.index({
  candidate: 1,
  createdAt: -1,
});

const CandidateProject = mongoose.model(
  "CandidateProject",
  candidateProjectSchema
);

export default CandidateProject;