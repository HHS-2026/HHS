
import mongoose from "mongoose";

const supportTicketSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      unique: true,
      index: true,
    },

    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
      index: true,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    category: {
      type: String,
      required: true,
      enum: [
        "Account",
        "Profile",
        "Resume",
        "Projects",
        "Messages",
        "Subscription",
        "Technical Issue",
        "Other",
      ],
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },

    priority: {
      type: String,
      enum: ["Normal", "High"],
      default: "Normal",
    },

    status: {
      type: String,
      enum: [
        "Open",
        "In Progress",
        "Waiting for Candidate",
        "Resolved",
        "Closed",
      ],
      default: "Open",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Generate unique ticket ID before saving.
supportTicketSchema.pre("validate", async function () {
  if (!this.ticketId && this.isNew) {
    let ticketId;
    let exists = true;

    while (exists) {
      const randomNumber = Math.floor(
        100000 + Math.random() * 900000
      );

      ticketId = `HHS-${randomNumber}`;

      exists = await mongoose.models.SupportTicket.exists({
        ticketId,
      });
    }

    this.ticketId = ticketId;
  }
});

const SupportTicket = mongoose.model(
  "SupportTicket",
  supportTicketSchema
);

export default SupportTicket;
