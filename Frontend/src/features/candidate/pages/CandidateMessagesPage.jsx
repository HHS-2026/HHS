import { useCallback } from "react";

import CandidateSectionPage from "../components/CandidateSectionPage";
import MessagingPanel from "../../../shared/components/MessagingPanel";
import {
  getMyConversations,
  getConversationMessages,
  replyToAdmin,
} from "../services/messageService";

function CandidateMessagesPage() {
  const loadContacts = useCallback(async () => {
    const conversations = await getMyConversations();
    return (Array.isArray(conversations) ? conversations : []).map((conv) => {
      const isCompany = conv.type === "company" || Boolean(conv.company);
      const companyName =
        conv.displayName ||
        conv.company?.brandName ||
        conv.company?.legalName ||
        "Company";

      return {
        id: conv._id,
        conversationId: conv._id,
        name: isCompany ? companyName : "HHS Support",
        subtitle: isCompany
          ? "Company conversation"
          : conv.admin?.email || "Official HHS communication",
        lastMessage: conv.lastMessage || "",
        lastMessageAt: conv.lastMessageAt || null,
        unreadCount: conv.unreadCount || 0,
      };
    });
  }, []);

  const loadMessages = useCallback(
    (conversationId) => getConversationMessages(conversationId),
    []
  );

  const sendMessage = useCallback(async ({ contact, content }) => {
    const message = await replyToAdmin(contact.conversationId, content);
    return {
      message,
      conversationId: contact.conversationId,
    };
  }, []);

  return (
    <CandidateSectionPage
      title="Messages"
      description="Chat in real time with HHS Admin and companies."
    >
      <MessagingPanel
        currentRole="candidate"
        listTitle="Your Conversations"
        listSubtitle="Messages from HHS Admin & companies."
        searchPlaceholder="Search conversations..."
        emptyListTitle="No conversations yet"
        emptyListText="Messages from HHS Admin and companies you applied to will appear here in real time."
        emptyChatTitle="Select a conversation"
        emptyChatText="Choose a conversation to view and reply to messages."
        loadContacts={loadContacts}
        loadMessages={loadMessages}
        sendMessage={sendMessage}
      />
    </CandidateSectionPage>
  );
}

export default CandidateMessagesPage;
