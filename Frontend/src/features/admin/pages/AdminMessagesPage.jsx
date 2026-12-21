import { useCallback, useState } from "react";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import MessagingPanel from "../../../shared/components/MessagingPanel";
import {
  getAdminMessageUsers,
  getAdminMessageCompanies,
  getAdminConversationMessages,
  sendAdminMessageToCandidate,
  sendAdminMessageToCompany,
} from "../../../shared/services/messagingService";
import "./AdminMessagesPage.css";

const CANDIDATE_TYPES = ["admin"];
const COMPANY_TYPES = ["admin_company"];

function AdminMessagesPage() {
  const [activeTab, setActiveTab] = useState("candidates");
  const isCompanies = activeTab === "companies";

  const loadContacts = useCallback(
    () =>
      isCompanies ? getAdminMessageCompanies() : getAdminMessageUsers(),
    [isCompanies]
  );

  const loadMessages = useCallback(
    (conversationId) => getAdminConversationMessages(conversationId),
    []
  );

  const sendMessage = useCallback(
    ({ contact, content }) =>
      isCompanies
        ? sendAdminMessageToCompany(contact.id, content)
        : sendAdminMessageToCandidate(contact.id, content),
    [isCompanies]
  );

  return (
    <div className="admin-layout">
      <AdminSidebar />

      <main className="admin-main">
        <AdminHeader />

        <div className="admin-dashboard admin-messages-page">
          <div className="admin-page-heading">
            <div>
              <p>COMMUNICATION</p>
              <h1>Messages</h1>
              <span>
                Message registered candidates and companies directly in real
                time.
              </span>
            </div>

            <div className="admin-msg-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={!isCompanies}
                className={`admin-msg-tab${!isCompanies ? " active" : ""}`}
                onClick={() => setActiveTab("candidates")}
              >
                Candidates
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isCompanies}
                className={`admin-msg-tab${isCompanies ? " active" : ""}`}
                onClick={() => setActiveTab("companies")}
              >
                Companies
              </button>
            </div>
          </div>

          <MessagingPanel
            key={activeTab}
            currentRole="admin"
            acceptedConversationTypes={
              isCompanies ? COMPANY_TYPES : CANDIDATE_TYPES
            }
            listTitle={isCompanies ? "Companies" : "Candidates"}
            listSubtitle={
              isCompanies
                ? "All registered companies."
                : "All registered candidates."
            }
            searchPlaceholder={
              isCompanies
                ? "Search companies by name or email..."
                : "Search candidates by name or email..."
            }
            emptyListTitle={
              isCompanies ? "No companies found" : "No candidates found"
            }
            emptyListText={
              isCompanies
                ? "Registered company profiles will appear here."
                : "Registered candidate profiles will appear here."
            }
            emptyChatTitle={
              isCompanies ? "Select a company" : "Select a candidate"
            }
            emptyChatText={
              isCompanies
                ? "Pick a company from the list to start a real-time chat."
                : "Pick a candidate from the list to start a real-time chat."
            }
            loadContacts={loadContacts}
            loadMessages={loadMessages}
            sendMessage={sendMessage}
            showUserDropdown
            dropdownLabel={
              isCompanies
                ? "Select company to chat"
                : "Select candidate to chat"
            }
          />
        </div>
      </main>
    </div>
  );
}

export default AdminMessagesPage;
