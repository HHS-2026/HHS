
import mongoose from "mongoose";

import Candidate from "../models/Candidate.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

// ==========================================
// ADMIN: GET ALL MY CONVERSATIONS
// ==========================================

export const getAdminConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      admin: req.user.id,
    })
      .populate({
        path: "candidate",
        select: "firstName lastName user",
        populate: {
          path: "user",
          select: "email",
        },
      })
      .sort({ lastMessageAt: -1 });

    res.status(200).json({
      success: true,
      data: conversations,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ADMIN: SEND MESSAGE TO CANDIDATE
// ==========================================

export const adminSendMessage = async (req, res, next) => {
  try {
    const { candidateId } = req.params;
    const { content } = req.body;

    if (!mongoose.Types.ObjectId.isValid(candidateId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid candidate ID.",
      });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message content is required.",
      });
    }

    const candidate = await Candidate.findById(candidateId).select("_id");

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate not found.",
      });
    }

    let conversation = await Conversation.findOne({
      candidate: candidate._id,
      admin: req.user.id,
    });

    if (!conversation) {
      conversation = await Conversation.create({
        candidate: candidate._id,
        admin: req.user.id,
      });
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user.id,
      senderRole: "admin",
      content: content.trim(),
    });

    conversation.lastMessage = message.content;
    conversation.lastMessageAt = message.createdAt;

    await conversation.save();

    res.status(201).json({
      success: true,
      message: "Message sent successfully.",
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ADMIN: GET CONVERSATION MESSAGES
// ==========================================

export const getAdminMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      admin: req.user.id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }
    await Message.updateMany(
      {
        conversation: conversation._id,
        senderRole: "candidate",
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      }
    );

    const messages = await Message.find({
      conversation: conversation._id,
    }).sort({ createdAt: 1 });


    res.status(200).json({
      success: true,
      data: messages,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ADMIN: REPLY TO CANDIDATE
// ==========================================

export const adminReplyMessage = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { content } = req.body;

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message content is required.",
      });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      admin: req.user.id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user.id,
      senderRole: "admin",
      content: content.trim(),
    });

    conversation.lastMessage = message.content;
    conversation.lastMessageAt = message.createdAt;

    await conversation.save();

    res.status(201).json({
      success: true,
      message: "Reply sent successfully.",
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// CANDIDATE: GET MY CONVERSATIONS
// ==========================================

export const getCandidateConversations = async (req, res, next) => {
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

    const conversations = await Conversation.find({
      candidate: candidate._id,
    })
      .populate("admin", "email")
      .sort({ lastMessageAt: -1 });

    res.status(200).json({
      success: true,
      data: conversations,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// CANDIDATE: GET MY CONVERSATION MESSAGES
// ==========================================

export const getCandidateMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const candidate = await Candidate.findOne({
      user: req.user.id,
    }).select("_id");

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found.",
      });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      candidate: candidate._id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    await Message.updateMany(
      {
        conversation: conversation._id,
        senderRole: "admin",
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      }
    );
    const messages = await Message.find({
      conversation: conversation._id,
    }).sort({ createdAt: 1 });


    res.status(200).json({
      success: true,
      data: messages,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// CANDIDATE: REPLY TO ADMIN
// ==========================================

export const candidateReplyMessage = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { content } = req.body;

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message content is required.",
      });
    }

    const candidate = await Candidate.findOne({
      user: req.user.id,
    }).select("_id");

    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found.",
      });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      candidate: candidate._id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user.id,
      senderRole: "candidate",
      content: content.trim(),
    });

    conversation.lastMessage = message.content;
    conversation.lastMessageAt = message.createdAt;

    await conversation.save();

    res.status(201).json({
      success: true,
      message: "Reply sent successfully.",
      data: message,
    });
  } catch (error) {
    next(error);
  }
};
