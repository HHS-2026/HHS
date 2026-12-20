
import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const notificationSchema = new Schema(
  {
    // User who will receive this notification
    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    recipientRole: {
      type: String,
      enum: ["candidate", "company", "admin"],
      required: true,
    },

    type: {
      type: String,
      enum: [
        "application_update",
        "job_recommendation",
        "company_message",
        "platform_announcement",
        "system",
        "interview_invitation",
        "interview_response",
        "project_feedback",
        "project_assigned",
        "shortlist_request",
        "interview_request",
        "internship_request",
"internship_update",
      ],
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    // Optional link to related application, job, etc.
    relatedEntity: {
      entityType: {
        type: String,
        enum: ["application", "job", "conversation", "announcement", "interview", "mockInterview", "project",
          "shortlistRequest","interviewRequest","internshipRequest",
"internship",
        ],
        default: null,
      },
      entityId: {
        type: Schema.Types.ObjectId,
        default: null,
      },
    },

    isRead: {
      type: Boolean,
      default: false,
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Efficient notification queries
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

const Notification =
  models.Notification || model("Notification", notificationSchema);

export default Notification;
