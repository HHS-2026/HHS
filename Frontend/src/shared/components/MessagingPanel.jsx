import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MessageCircle, Search, Send } from "lucide-react";

import { subscribeToRealtimeMessages } from "../../features/candidate/services/socketClient";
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

function sortContacts(list) {
  return [...list].sort((a, b) => {
    const tA = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
    const tB = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
    if (tB !== tA) return tB - tA;
    return (a.name || "").localeCompare(b.name || "");
  });
}

/**
 * Shared real-time messaging UI reused by Admin and Company portals.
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
  const [contacts, setContacts] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [search, setSearch] = useState("");
  const [content, setContent] = useState("");

  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const endRef = useRef(null);
  const selectedRef = useRef(null);

  const selectedContact = useMemo(
    () => contacts.find((c) => c.id === selectedId) || null,
    [contacts, selectedId]
  );

  useEffect(() => {
    selectedRef.current = selectedContact;
  }, [selectedContact]);

  const fetchContacts = useCallback(async () => {
    try {
      setLoadingContacts(true);
      setError("");
      const data = await loadContacts();
      const sorted = sortContacts(Array.isArray(data) ? data : []);
      setContacts(sorted);
      setSelectedId((prev) =>
        prev && sorted.some((c) => c.id === prev)
          ? prev
          : sorted[0]?.id || null
      );
    } catch (err) {
      setError(err.message || "Failed to load users.");
    } finally {
      setLoadingContacts(false);
    }
  }, [loadContacts]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  // Load messages when selected contact's conversation changes
  const activeConversationId = selectedContact?.conversationId || null;

  useEffect(() => {
    let cancelled = false;

    if (!activeConversationId) {
      setMessages([]);
      setLoadingMessages(false);
      return undefined;
    }

    const run = async () => {
      try {
        setLoadingMessages(true);
        setError("");
        const data = await loadMessages(activeConversationId);
        if (cancelled) return;
        setMessages(Array.isArray(data) ? data : []);
        setContacts((prev) =>
          prev.map((c) =>
            c.conversationId === activeConversationId
              ? { ...c, unreadCount: 0 }
              : c
          )
        );
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load messages.");
        }
      } finally {
        if (!cancelled) setLoadingMessages(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [activeConversationId, loadMessages]);

  // Auto-scroll to latest message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Real-time Socket.IO incoming messages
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

      const incoming = payload.message;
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

      if (isMatchingActive) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === incoming._id)) return prev;
          return [...prev, incoming];
        });
      }

      setContacts((prev) => {
        const exists = prev.some(
          (c) =>
            c.conversationId === payload.conversationId ||
            (currentRole !== "candidate" &&
              targetEntityId &&
              c.id === targetEntityId)
        );

        if (!exists) {
          // Brand new contact/conversation -> reload list
          loadContacts()
            .then((fresh) => {
              if (Array.isArray(fresh)) {
                setContacts(sortContacts(fresh));
              }
            })
            .catch(() => {});
          return prev;
        }

        const updated = prev.map((c) => {
          const match =
            c.conversationId === payload.conversationId ||
            (currentRole !== "candidate" &&
              targetEntityId &&
              c.id === targetEntityId);
          if (!match) return c;

          const shouldIncrementUnread =
            !isMatchingActive && incoming.senderRole !== currentRole;

          return {
            ...c,
            conversationId: payload.conversationId,
            lastMessage: payload.lastMessage || incoming.content,
            lastMessageAt: payload.lastMessageAt || incoming.createdAt,
            unreadCount: isMatchingActive
              ? 0
              : shouldIncrementUnread
                ? (c.unreadCount || 0) + 1
                : c.unreadCount || 0,
          };
        });

        return sortContacts(updated);
      });
    });

    return unsubscribe;
  }, [currentRole, loadContacts, acceptedConversationTypes]);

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

    try {
      setSending(true);
      setError("");

      const result = await sendMessage({
        contact: selectedContact,
        content: trimmed,
      });

      const sentMsg = result?.message;
      const newConversationId =
        result?.conversationId ||
        sentMsg?.conversation ||
        selectedContact.conversationId;

      if (sentMsg?._id) {
        setMessages((prev) =>
          prev.some((m) => m._id === sentMsg._id) ? prev : [...prev, sentMsg]
        );
      }

      setContent("");

      setContacts((prev) =>
        sortContacts(
          prev.map((c) =>
            c.id === selectedContact.id
              ? {
                  ...c,
                  conversationId: newConversationId,
                  lastMessage: sentMsg?.content || trimmed,
                  lastMessageAt: sentMsg?.createdAt || new Date().toISOString(),
                  unreadCount: 0,
                }
              : c
          )
        )
      );
    } catch (err) {
      setError(err.message || "Failed to send message.");
    } finally {
      setSending(false);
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
                      setSelectedId(e.target.value);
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
              onChange={(e) => setSearch(e.target.value)}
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
                  onClick={() => setSelectedId(contact.id)}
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
