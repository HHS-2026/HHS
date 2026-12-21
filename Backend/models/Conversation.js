
import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    
    type: {
      type: String,
      enum: ["admin", "company", "admin_company"],
      default: "admin",
      index: true,
    },

    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: function () {
        return this.type !== "admin_company";
      },
      default: undefined,
    },

    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: function () {
        return this.type !== "company";
      },
      default: undefined,
    },

    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: function () {
        return this.type === "company" || this.type === "admin_company";
      },
      default: undefined,
    },

    lastMessage: {
      type: String,
      default: "",
    },

    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// One conversation per candidate-admin pair
conversationSchema.index(
  { candidate: 1, admin: 1 },
  {
    unique: true,
    name: "uniq_candidate_admin",
    partialFilterExpression: {
      candidate: { $type: "objectId" },
      admin: { $type: "objectId" },
    },
  }
);

// One conversation per candidate-company pair
conversationSchema.index(
  { candidate: 1, company: 1 },
  {
    unique: true,
    name: "uniq_candidate_company",
    partialFilterExpression: {
      candidate: { $type: "objectId" },
      company: { $type: "objectId" },
    },
  }
);

// One conversation per admin-company pair
conversationSchema.index(
  { admin: 1, company: 1 },
  {
    unique: true,
    name: "uniq_admin_company",
    partialFilterExpression: {
      type: "admin_company",
      admin: { $type: "objectId" },
      company: { $type: "objectId" },
    },
  }
);

const Conversation = mongoose.model(
  "Conversation",
  conversationSchema
);

export default Conversation;
