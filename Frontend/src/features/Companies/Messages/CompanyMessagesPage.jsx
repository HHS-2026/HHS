import { useCallback } from "react";

import MessagingPanel from "../../../shared/components/MessagingPanel";
import {
  getCompanyMessageContacts,
  getCompanyConversationMessages,
  sendCompanyMessageToCandidate,
  replyCompanyToConversation,
} from "../../../shared/services/messagingService";

const COMPANY_ACCEPTED_TYPES = ["company", "admin_company"];
const isApplicantContact = (contact) => contact.contactType !== "admin";

function CompanyMessagesPage() {
  const loadContacts = useCallback(() => getCompanyMessageContacts(), []);
  const loadMessages = useCallback(
    (conversationId) => getCompanyConversationMessages(conversationId),
    []
  );
  const sendMessage = useCallback(
    ({ contact, content }) =>
      contact.contactType === "admin" && contact.conversationId
        ? replyCompanyToConversation(contact.conversationId, content)
        : sendCompanyMessageToCandidate(contact.id, content),
    []
  );

  return (
    <div style={{ padding: "28px 32px" }}>
      <MessagingPanel
        currentRole="company"
        acceptedConversationTypes={COMPANY_ACCEPTED_TYPES}
        listTitle="Contacts"
        listSubtitle="HHS Admin & candidates who applied to your jobs."
        searchPlaceholder="Search applicants, admin, or job titles..."
        emptyListTitle="No conversations yet"
        emptyListText="Messages from HHS Admin and candidates who apply to your jobs will appear here."
        emptyChatTitle="Select a contact"
        emptyChatText="Choose a contact from the list to chat in real time."
        loadContacts={loadContacts}
        loadMessages={loadMessages}
        sendMessage={sendMessage}
        showUserDropdown
        dropdownLabel="Select applicant to chat"
        dropdownFilter={isApplicantContact}
      />
    </div>
  );
}

export default CompanyMessagesPage;
