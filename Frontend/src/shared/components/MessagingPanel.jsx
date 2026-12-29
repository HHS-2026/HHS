import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { MessageCircle, Search, Send } from "lucide-react";

// Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
// import { subscribeToRealtimeMessages } from "../../features/candidate/services/socketClient";
import {
  fetchConversationMessagesThunk,
  fetchMessageContactsThunk,
  //receiveRealtimeMessage,
  resetMessagesState,
  sendMessageThunk,
  setMessagesSearch,
  setSelectedContactId,
} from "../../store/messagesSlice";
import "./MessagingPanel.css";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatMessageTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  if (isToday) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  });
}

function formatFullTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/**
 * Shared real-time messaging UI reused by Admin, Company, and Candidate portals (powered by Redux Toolkit).
 */
function MessagingPanel({
  currentRole,
  listTitle = "Users",
  listSubtitle = "Select a user to start chatting.",
  searchPlaceholder = "Search users...",
  emptyListTitle = "No users found",
  emptyListText = "Available users will appear here.",
  emptyChatTitle = "Select a user",
  emptyChatText = "Choose a user from the list to view messages or start a conversation.",
  loadContacts,
  loadMessages,
  sendMessage,
  showUserDropdown = false,
  dropdownLabel = "Select user to chat",
  dropdownFilter = null,
  acceptedConversationTypes = null,
}) {
  const dispatch = useDispatch();
  const {
    contacts,
    selectedId,
    messages,
    search,
    loadingContacts,
    loadingMessages,
    sending,
    error,
  } = useSelector((state) => state.messages);

  const [content, setContent] = useState("");

  const endRef = useRef(null);
  const selectedRef = useRef(null);
  const contactsRef = useRef(contacts);

  const selectedContact = useMemo(
    () => contacts.find((c) => c.id === selectedId) || null,
    [contacts, selectedId]
  );

  useEffect(() => {
    selectedRef.current = selectedContact;
  }, [selectedContact]);

  useEffect(() => {
    contactsRef.current = contacts;
  }, [contacts]);

  // Reset & load contacts from Redux thunk when mounted or tab/role changes
  useEffect(() => {
    dispatch(resetMessagesState());
    dispatch(fetchMessageContactsThunk({ loadContacts }));

    return () => {
      dispatch(resetMessagesState());
    };
  }, [dispatch, loadContacts]);

  // Load messages when selected contact's conversation changes
  const activeConversationId = selectedContact?.conversationId || null;

  useEffect(() => {
    if (!activeConversationId) return;
    dispatch(
      fetchConversationMessagesThunk({
        conversationId: activeConversationId,
        loadMessages,
      })
    );
  }, [dispatch, activeConversationId, loadMessages]);

  // Auto-scroll to latest message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // REST API polling fallback (replaces Socket.IO realtime listener)
  useEffect(() => {
    const POLL_INTERVAL_MS = 6000;
    const intervalId = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (!sessionStorage.getItem("token")) return;

      dispatch(fetchMessageContactsThunk({ loadContacts, silent: true }));

      const currentConversationId = selectedRef.current?.conversationId;
      if (currentConversationId) {
        dispatch(
          fetchConversationMessagesThunk({
            conversationId: currentConversationId,
            loadMessages,
            silent: true,
          })
        );
      }
    }, POLL_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [dispatch, loadContacts, loadMessages]);

  /* Socket.IO realtime listener disabled for Vercel serverless compatibility (kept for future use)
  // Real-time Socket.IO incoming messages -> dispatch into Redux store
  useEffect(() => {
    const unsubscribe = subscribeToRealtimeMessages((payload) => {
      if (!payload?.message || !payload.conversationId) return;
      if (
        Array.isArray(acceptedConversationTypes) &&
        acceptedConversationTypes.length > 0 &&
        payload.conversationType &&
        !acceptedConversationTypes.includes(payload.conversationType)
      ) {
        return;
      }

      if (
        !acceptedConversationTypes &&
        currentRole !== "candidate" &&
        payload.conversationType &&
        payload.conversationType !== currentRole
      ) {
        return;
      }

      const current = selectedRef.current;
      const targetEntityId =
        payload.conversationType === "admin_company"
          ? payload.companyId
          : payload.candidateId;

      const isMatchingActive =
        current &&
        (current.conversationId === payload.conversationId ||
          (currentRole !== "candidate" &&
            targetEntityId &&
            current.id === targetEntityId));

      const existsInList = contactsRef.current.some(
        (c) =>
          c.conversationId === payload.conversationId ||
          (currentRole !== "candidate" &&
            targetEntityId &&
            c.id === targetEntityId)
      );

      if (!existsInList) {
        dispatch(fetchMessageContactsThunk({ loadContacts }));
        return;
      }

      dispatch(
        receiveRealtimeMessage({
          payload,
          currentRole,
          isMatchingActive: Boolean(isMatchingActive),
        })
      );
    });

    return unsubscribe;
  }, [dispatch, currentRole, loadContacts, acceptedConversationTypes]);
  */

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;

    return contacts.filter((c) => {
      const jobsText = Array.isArray(c.jobTitles)
        ? c.jobTitles.join(" ").toLowerCase()
        : "";
      return (
        (c.name || "").toLowerCase().includes(q) ||
        (c.subtitle || "").toLowerCase().includes(q) ||
        jobsText.includes(q)
      );
    });
  }, [contacts, search]);

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || !selectedContact || sending) return;

    const action = await dispatch(
      sendMessageThunk({
        contact: selectedContact,
        content: trimmed,
        sendMessage,
      })
    );

    if (sendMessageThunk.fulfilled.match(action)) {
      setContent("");
    }
  };

  return (
    <div className="hhs-msg-shell">
      {/* Contacts List */}
      <aside className="hhs-msg-sidebar">
        <div className="hhs-msg-sidebar-head">
          <div className="hhs-msg-sidebar-top">
            <h3>{listTitle}</h3>
            <span className="hhs-msg-count">{contacts.length}</span>
          </div>
          <p className="hhs-msg-sidebar-sub">{listSubtitle}</p>

          {showUserDropdown && (() => {
            const dropdownItems =
              typeof dropdownFilter === "function"
                ? contacts.filter(dropdownFilter)
                : contacts;
            const dropdownValue = dropdownItems.some((c) => c.id === selectedId)
              ? selectedId
              : "";

            return (
              <div className="hhs-msg-dropdown-wrap">
                <label className="hhs-msg-dropdown-label" htmlFor="hhs-msg-user-select">
                  {dropdownLabel}
                </label>
                <select
                  id="hhs-msg-user-select"
                  className="hhs-msg-select"
                  value={dropdownValue}
                  onChange={(e) => {
                    if (e.target.value) {
                      dispatch(setSelectedContactId(e.target.value));
                    }
                  }}
                  disabled={loadingContacts || dropdownItems.length === 0}
                >
                  <option value="">
                    {loadingContacts
                      ? "Loading..."
                      : dropdownItems.length === 0
                        ? currentRole === "company"
                          ? "No applicants yet"
                          : "No records available"
                        : currentRole === "company"
                          ? "-- Select an applicant --"
                          : "-- Select --"}
                  </option>
                  {dropdownItems.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.subtitle})
                      {c.statusNote ? ` — ${c.statusNote}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            );
          })()}

          <div className="hhs-msg-search-wrap">
            <Search size={15} className="hhs-msg-search-icon" />
            <input
              type="text"
              className="hhs-msg-search"
              placeholder={searchPlaceholder}
              value={search}
              onChange={(e) => dispatch(setMessagesSearch(e.target.value))}
            />
          </div>
        </div>

        <div className="hhs-msg-list">
          {loadingContacts ? (
            <div className="hhs-msg-state">
              <p>Loading users...</p>
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="hhs-msg-state">
              <MessageCircle size={26} />
              <h4>{emptyListTitle}</h4>
              <p>{emptyListText}</p>
            </div>
          ) : (
            filteredContacts.map((contact) => {
              const isActive = contact.id === selectedId;
              return (
                <button
                  key={contact.id}
                  type="button"
                  className={`hhs-msg-contact${isActive ? " active" : ""}`}
                  onClick={() => dispatch(setSelectedContactId(contact.id))}
                >
                  <div className="hhs-msg-avatar">
                    {getInitials(contact.name)}
                  </div>

                  <div className="hhs-msg-contact-info">
                    <div className="hhs-msg-contact-top">
                      <strong>{contact.name}</strong>
                      {contact.lastMessageAt && (
                        <span className="hhs-msg-contact-time">
                          {formatMessageTime(contact.lastMessageAt)}
                        </span>
                      )}
                    </div>

                    <p className="hhs-msg-contact-email">{contact.subtitle}</p>

                    {Array.isArray(contact.jobTitles) &&
                      contact.jobTitles.length > 0 && (
                        <div className="hhs-msg-jobs">
                          {contact.jobTitles.slice(0, 2).map((job) => (
                            <span key={job} className="hhs-msg-job-tag">
                              {job}
                            </span>
                          ))}
                          {contact.jobTitles.length > 2 && (
                            <span className="hhs-msg-job-tag">
                              +{contact.jobTitles.length - 2}
                            </span>
                          )}
                        </div>
                      )}

                    <div className="hhs-msg-contact-bottom">
                      <p className="hhs-msg-preview">
                        {contact.lastMessage ||
                          contact.statusNote ||
                          "No messages yet — say hi!"}
                      </p>
                      {contact.unreadCount > 0 && (
                        <span className="hhs-msg-unread">
                          {contact.unreadCount > 99
                            ? "99+"
                            : contact.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Active Chat Panel */}
      <section className="hhs-msg-chat">
        {!selectedContact ? (
          <div className="hhs-msg-state">
            <MessageCircle size={32} />
            <h4>{emptyChatTitle}</h4>
            <p>{emptyChatText}</p>
          </div>
        ) : (
          <>
            <header className="hhs-msg-chat-header">
              <div className="hhs-msg-avatar">
                {getInitials(selectedContact.name)}
              </div>
              <div className="hhs-msg-chat-meta">
                <h3>{selectedContact.name}</h3>
                <p>
                  {selectedContact.subtitle}
                  {Array.isArray(selectedContact.jobTitles) &&
                  selectedContact.jobTitles.length > 0
                    ? ` • Applied: ${selectedContact.jobTitles.join(", ")}`
                    : ""}
                </p>
              </div>
              <span className="hhs-msg-live-pill">Live Chat</span>
            </header>

            <div className="hhs-msg-body">
              {loadingMessages ? (
                <div className="hhs-msg-state">
                  <p>Loading messages...</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="hhs-msg-state">
                  <MessageCircle size={28} />
                  <h4>Start a conversation</h4>
                  <p>
                    Send your first message to {selectedContact.name}. They will
                    receive it in real time.
                  </p>
                </div>
              ) : (
                messages.map((message) => {
                  const isMine = message.senderRole === currentRole;
                  return (
                    <div
                      key={message._id}
                      className={`hhs-msg-row ${isMine ? "mine" : "theirs"}`}
                    >
                      <div className="hhs-msg-bubble">
                        <p>{message.content}</p>
                        <div className="hhs-msg-meta">
                          <span>{formatFullTime(message.createdAt)}</span>
                          {isMine && (
                            <span>{message.isRead ? "✓✓" : "✓"}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            {error && <div className="hhs-msg-error">{error}</div>}

            <form className="hhs-msg-form" onSubmit={handleSend}>
              <input
                type="text"
                className="hhs-msg-input"
                placeholder={
                  selectedContact.canMessage === false
                    ? `${selectedContact.name} has not completed their profile yet.`
                    : `Message ${selectedContact.name}...`
                }
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={5000}
                disabled={
                  sending ||
                  loadingMessages ||
                  selectedContact.canMessage === false
                }
              />
              <button
                type="submit"
                className="hhs-msg-send-btn"
                disabled={
                  !content.trim() ||
                  sending ||
                  loadingMessages ||
                  selectedContact.canMessage === false
                }
              >
                <Send size={15} />
                {sending ? "Sending..." : "Send"}
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

export default MessagingPanel;
