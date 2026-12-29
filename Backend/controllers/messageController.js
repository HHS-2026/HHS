
import mongoose from "mongoose";

import Candidate from "../models/Candidate.js";
import Company from "../models/Company.js";
import User from "../models/User.js";
import Application from "../models/Application.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
// Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
// import { emitToUser } from "../socket/socketServer.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getCandidateName = (candidate) =>
  `${candidate?.firstName || ""} ${candidate?.lastName || ""}`.trim() ||
  "Candidate";

const getCompanyName = (company) =>
  company?.brandName || company?.legalName || "Company";

// Push a newly created message to both participants in real time
const broadcastMessage = async (conversation, message) => {
  try {
    const [candidate, company] = await Promise.all([
      conversation.candidate
        ? Candidate.findById(conversation.candidate).select("user").lean()
        : null,
      conversation.company
        ? Company.findById(conversation.company).select("user").lean()
        : null,
    ]);

    const payload = {
      conversationId: conversation._id.toString(),
      conversationType: conversation.type || "admin",
      candidateId: conversation.candidate?.toString() || null,
      companyId: conversation.company?.toString() || null,
      adminId: conversation.admin?.toString() || null,
      lastMessage: conversation.lastMessage,
      lastMessageAt: conversation.lastMessageAt,
      message: message.toObject ? message.toObject() : message,
    };

    const recipients = new Set();
    if (candidate?.user) recipients.add(candidate.user.toString());
    if (conversation.admin) recipients.add(conversation.admin.toString());
    if (company?.user) recipients.add(company.user.toString());

    // Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
    // recipients.forEach((userId) => emitToUser(userId, "message:new", payload));
  } catch (error) {
    console.error("Message broadcast failed:", error.message);
  }
};

const createMessageInConversation = async ({
  conversation,
  senderId,
  senderRole,
  content,
}) => {
  const message = await Message.create({
    conversation: conversation._id,
    sender: senderId,
    senderRole,
    content,
  });

  conversation.lastMessage = message.content;
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();

  await broadcastMessage(conversation, message);

  return message;
};

// Unread counts per conversation for messages NOT sent by the viewer role
const getUnreadCountMap = async (conversationIds, viewerRole) => {
  if (!conversationIds.length) return new Map();

  const rows = await Message.aggregate([
    {
      $match: {
        conversation: { $in: conversationIds },
        senderRole: { $ne: viewerRole },
        isRead: false,
      },
    },
    { $group: { _id: "$conversation", count: { $sum: 1 } } },
  ]);

  return new Map(rows.map((row) => [row._id.toString(), row.count]));
};

const getCompanyForUser = async (userId) =>
  Company.findOne({ user: userId }).select("_id brandName legalName").lean();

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
// ADMIN: USERS (CANDIDATES) LIST FOR MESSAGING
// ==========================================

export const getAdminMessageUsers = async (req, res, next) => {
  try {
    const [candidates, conversations] = await Promise.all([
      Candidate.find({})
        .select("firstName lastName headline user")
        .populate("user", "email")
        .sort({ createdAt: -1 })
        .lean(),
      Conversation.find({
        admin: req.user.id,
        type: { $ne: "admin_company" },
      })
        .select("_id candidate lastMessage lastMessageAt")
        .lean(),
    ]);

    const conversationByCandidate = new Map(
      conversations
        .filter((conv) => conv.candidate)
        .map((conv) => [conv.candidate.toString(), conv])
    );

    const unreadMap = await getUnreadCountMap(
      conversations.map((conv) => conv._id),
      "admin"
    );

    const users = candidates.map((candidate) => {
      const candId = candidate._id.toString();
      const conv = conversationByCandidate.get(candId);
      return {
        id: candId,
        name: getCandidateName(candidate),
        subtitle: candidate.user?.email || candidate.headline || "Candidate",
        conversationId: conv?._id?.toString() || null,
        lastMessage: conv?.lastMessage || "",
        lastMessageAt: conv?.lastMessageAt || null,
        unreadCount: conv ? unreadMap.get(conv._id.toString()) || 0 : 0,
        canMessage: true,
      };
    });

    res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ADMIN: COMPANIES LIST FOR MESSAGING
// ==========================================

export const getAdminMessageCompanies = async (req, res, next) => {
  try {
    const [companies, conversations] = await Promise.all([
      Company.find({})
        .select("brandName legalName companyEmail user")
        .populate("user", "email")
        .sort({ createdAt: -1 })
        .lean(),
      Conversation.find({
        admin: req.user.id,
        type: "admin_company",
      })
        .select("_id company lastMessage lastMessageAt")
        .lean(),
    ]);

    const conversationByCompany = new Map(
      conversations
        .filter((conv) => conv.company)
        .map((conv) => [conv.company.toString(), conv])
    );

    const unreadMap = await getUnreadCountMap(
      conversations.map((conv) => conv._id),
      "admin"
    );

    const list = companies.map((company) => {
      const compId = company._id.toString();
      const conv = conversationByCompany.get(compId);
      return {
        id: compId,
        name: getCompanyName(company),
        subtitle:
          company.user?.email || company.companyEmail || "Company",
        conversationId: conv?._id?.toString() || null,
        lastMessage: conv?.lastMessage || "",
        lastMessageAt: conv?.lastMessageAt || null,
        unreadCount: conv ? unreadMap.get(conv._id.toString()) || 0 : 0,
        canMessage: true,
      };
    });

    res.status(200).json({
      success: true,
      data: list,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ADMIN: SEND MESSAGE TO COMPANY
// ==========================================

export const adminSendCompanyMessage = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { content } = req.body;

    if (!isValidId(companyId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid company ID.",
      });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message content is required.",
      });
    }

    const company = await Company.findById(companyId).select("_id");

    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company not found.",
      });
    }

    let conversation = await Conversation.findOne({
      type: "admin_company",
      company: company._id,
      admin: req.user.id,
    });

    if (!conversation) {
      conversation = await Conversation.create({
        type: "admin_company",
        company: company._id,
        admin: req.user.id,
      });
    }

    const message = await createMessageInConversation({
      conversation,
      senderId: req.user.id,
      senderRole: "admin",
      content: content.trim(),
    });

    res.status(201).json({
      success: true,
      message: "Message sent successfully.",
      data: message,
      conversationId: conversation._id,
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

    if (!isValidId(candidateId)) {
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
        type: "admin",
        candidate: candidate._id,
        admin: req.user.id,
      });
    }

    const message = await createMessageInConversation({
      conversation,
      senderId: req.user.id,
      senderRole: "admin",
      content: content.trim(),
    });

    res.status(201).json({
      success: true,
      message: "Message sent successfully.",
      data: message,
      conversationId: conversation._id,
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

    if (!isValidId(conversationId)) {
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
        senderRole: { $ne: "admin" },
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

    if (!isValidId(conversationId)) {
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

    const message = await createMessageInConversation({
      conversation,
      senderId: req.user.id,
      senderRole: "admin",
      content: content.trim(),
    });

    res.status(201).json({
      success: true,
      message: "Reply sent successfully.",
      data: message,
      conversationId: conversation._id,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// COMPANY: CANDIDATES WHO APPLIED TO MY JOBS
// ==========================================

export const getCompanyMessageContacts = async (req, res, next) => {
  try {
    const company = await getCompanyForUser(req.user.id);

    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company profile not found.",
      });
    }

    const [applications, conversations] = await Promise.all([
      Application.find({ company: company._id })
        .select("candidate job createdAt")
        .populate({
          path: "candidate",
          select: "firstName lastName headline user",
          populate: { path: "user", select: "email" },
        })
        .populate("job", "title")
        .sort({ createdAt: -1 })
        .lean(),
      Conversation.find({ company: company._id })
        .select("_id type candidate admin lastMessage lastMessageAt")
        .populate("admin", "email")
        .lean(),
    ]);

    const conversationByCandidate = new Map(
      conversations
        .filter((conv) => conv.candidate && conv.type !== "admin_company")
        .map((conv) => [conv.candidate.toString(), conv])
    );

    const unreadMap = await getUnreadCountMap(
      conversations.map((conv) => conv._id),
      "company"
    );

    const contactsMap = new Map();

    for (const conv of conversations) {
      if (conv.type !== "admin_company") continue;
      const key = `admin-${conv._id.toString()}`;
      contactsMap.set(key, {
        id: key,
        contactType: "admin",
        name: "HHS Support",
        subtitle: conv.admin?.email || "HHS Admin",
        jobTitles: [],
        conversationId: conv._id.toString(),
        lastMessage: conv.lastMessage || "",
        lastMessageAt: conv.lastMessageAt || null,
        unreadCount: unreadMap.get(conv._id.toString()) || 0,
      });
    }

    for (const application of applications) {
      const candidate = application.candidate;
      if (!candidate?._id) continue;

      const candidateId = candidate._id.toString();
      const jobTitle = application.job?.title || "";

      if (!contactsMap.has(candidateId)) {
        const conv = conversationByCandidate.get(candidateId);
        contactsMap.set(candidateId, {
          id: candidateId,
          name: getCandidateName(candidate),
          subtitle: candidate.user?.email || candidate.headline || "Candidate",
          jobTitles: jobTitle ? [jobTitle] : [],
          conversationId: conv?._id?.toString() || null,
          lastMessage: conv?.lastMessage || "",
          lastMessageAt: conv?.lastMessageAt || null,
          unreadCount: conv ? unreadMap.get(conv._id.toString()) || 0 : 0,
        });
      } else if (jobTitle) {
        const existing = contactsMap.get(candidateId);
        if (!existing.jobTitles.includes(jobTitle)) {
          existing.jobTitles.push(jobTitle);
        }
      }
    }

    res.status(200).json({
      success: true,
      data: Array.from(contactsMap.values()),
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// COMPANY: SEND MESSAGE TO APPLICANT
// ==========================================

export const companySendMessage = async (req, res, next) => {
  try {
    const { candidateId } = req.params;
    const { content } = req.body;

    if (!isValidId(candidateId)) {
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

    const company = await getCompanyForUser(req.user.id);

    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company profile not found.",
      });
    }

    const hasApplied = await Application.exists({
      company: company._id,
      candidate: candidateId,
    });

    if (!hasApplied) {
      return res.status(403).json({
        success: false,
        message: "You can only message candidates who applied to your jobs.",
      });
    }

    let conversation = await Conversation.findOne({
      candidate: candidateId,
      company: company._id,
    });

    if (!conversation) {
      conversation = await Conversation.create({
        type: "company",
        candidate: candidateId,
        company: company._id,
      });
    }

    const message = await createMessageInConversation({
      conversation,
      senderId: req.user.id,
      senderRole: "company",
      content: content.trim(),
    });

    res.status(201).json({
      success: true,
      message: "Message sent successfully.",
      data: message,
      conversationId: conversation._id,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// COMPANY: GET CONVERSATION MESSAGES
// ==========================================

export const getCompanyMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    if (!isValidId(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const company = await getCompanyForUser(req.user.id);

    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company profile not found.",
      });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      company: company._id,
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
        senderRole: { $ne: "company" },
        isRead: false,
      },
      { $set: { isRead: true, readAt: new Date() } }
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
// COMPANY: REPLY IN CONVERSATION (ADMIN OR CANDIDATE)
// ==========================================

export const companyReplyMessage = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { content } = req.body;

    if (!isValidId(conversationId)) {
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

    const company = await getCompanyForUser(req.user.id);

    if (!company) {
      return res.status(404).json({
        success: false,
        message: "Company profile not found.",
      });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      company: company._id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const message = await createMessageInConversation({
      conversation,
      senderId: req.user.id,
      senderRole: "company",
      content: content.trim(),
    });

    res.status(201).json({
      success: true,
      message: "Reply sent successfully.",
      data: message,
      conversationId: conversation._id,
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
      .populate("company", "brandName legalName")
      .sort({ lastMessageAt: -1 })
      .lean();

    const unreadMap = await getUnreadCountMap(
      conversations.map((conv) => conv._id),
      "candidate"
    );

    res.status(200).json({
      success: true,
      data: conversations.map((conv) => ({
        ...conv,
        type: conv.type || (conv.company ? "company" : "admin"),
        displayName: conv.company ? getCompanyName(conv.company) : "HHS Support",
        unreadCount: unreadMap.get(conv._id.toString()) || 0,
      })),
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

    if (!isValidId(conversationId)) {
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
        senderRole: { $ne: "candidate" },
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
// CANDIDATE: REPLY TO ADMIN / COMPANY
// ==========================================

export const candidateReplyMessage = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { content } = req.body;

    if (!isValidId(conversationId)) {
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

    const message = await createMessageInConversation({
      conversation,
      senderId: req.user.id,
      senderRole: "candidate",
      content: content.trim(),
    });

    res.status(201).json({
      success: true,
      message: "Reply sent successfully.",
      data: message,
      conversationId: conversation._id,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// CANDIDATE / COMPANY: NEED ASSISTANCE -> ADMIN
// ==========================================

export const sendAssistanceMessage = async (req, res, next) => {
  try {
    const rawContent =
      typeof req.body?.content === "string" ? req.body.content.trim() : "";

    if (!rawContent) {
      return res.status(400).json({
        success: false,
        message: "Please enter your message details.",
      });
    }

    const adminUser = await User.findOne({
      role: "admin",
      accountStatus: "active",
    })
      .sort({ createdAt: 1 })
      .select("_id")
      .lean();

    if (!adminUser) {
      return res.status(404).json({
        success: false,
        message: "No active HHS admin account is available right now.",
      });
    }

    const role = req.user.role;
    let conversation = null;

    if (role === "candidate") {
      const candidate = await Candidate.findOne({ user: req.user.id })
        .select("_id")
        .lean();

      if (!candidate) {
        return res.status(404).json({
          success: false,
          message: "Please complete your candidate profile first.",
        });
      }

      conversation = await Conversation.findOne({
        candidate: candidate._id,
        admin: adminUser._id,
      });

      if (!conversation) {
        conversation = await Conversation.create({
          type: "admin",
          candidate: candidate._id,
          admin: adminUser._id,
        });
      }
    } else if (role === "company") {
      const company = await Company.findOne({ user: req.user.id })
        .select("_id")
        .lean();

      if (!company) {
        return res.status(404).json({
          success: false,
          message: "Please complete your company profile first.",
        });
      }

      conversation = await Conversation.findOne({
        type: "admin_company",
        company: company._id,
        admin: adminUser._id,
      });

      if (!conversation) {
        conversation = await Conversation.create({
          type: "admin_company",
          company: company._id,
          admin: adminUser._id,
        });
      }
    } else {
      return res.status(403).json({
        success: false,
        message: "Only candidates and companies can send assistance requests.",
      });
    }

    const message = await createMessageInConversation({
      conversation,
      senderId: req.user.id,
      senderRole: role,
      content: rawContent,
    });

    res.status(201).json({
      success: true,
      message: "Your message has been sent to HHS Support.",
      data: message,
      conversationId: conversation._id,
    });
  } catch (error) {
    next(error);
  }
};
