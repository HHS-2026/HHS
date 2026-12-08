
import { useEffect, useState } from "react";

import CandidateSectionPage from "../components/CandidateSectionPage";

import {
  getMyConversations,
  getConversationMessages,
  replyToAdmin,
} from "../services/messageService";



function CandidateMessagesPage() {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);

  const [content, setContent] = useState("");

  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");

  // Load conversations
  useEffect(() => {
    const loadConversations = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getMyConversations();

        setConversations(data);

        if (data.length > 0) {
          setSelectedConversation(data[0]);
        }
      } catch (err) {
        setError(err.message || "Failed to load conversations.");
      } finally {
        setLoading(false);
      }
    };

    loadConversations();
  }, []);

  // Load selected conversation messages
  useEffect(() => {
    if (!selectedConversation) {
      setMessages([]);
      return;
    }

    const loadMessages = async () => {
      try {
        setMessagesLoading(true);
        setError("");

        const data = await getConversationMessages(
          selectedConversation._id
        );

        setMessages(data);
      } catch (err) {
        setError(err.message || "Failed to load messages.");
      } finally {
        setMessagesLoading(false);
      }
    };

    loadMessages();
  }, [selectedConversation]);

  // Send reply
  const handleSendMessage = async (e) => {
    e.preventDefault();

    const trimmedContent = content.trim();

    if (!trimmedContent || !selectedConversation || sending) return;

    try {
      setSending(true);
      setError("");

      const newMessage = await replyToAdmin(
        selectedConversation._id,
        trimmedContent
      );

      setMessages((prev) => [...prev, newMessage]);
      setContent("");

      setConversations((prev) =>
        prev.map((conversation) =>
          conversation._id === selectedConversation._id
            ? {
                ...conversation,
                lastMessage: newMessage.content,
                lastMessageAt: newMessage.createdAt,
              }
            : conversation
        )
      );
    } catch (err) {
      setError(err.message || "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <CandidateSectionPage
      title="Messages"
      description="Manage your conversations and notifications."
    >
      <div className="candidate-messages-layout">

        {/* Conversations Sidebar */}
        <div className="candidate-messages-sidebar">
          <div className="candidate-messages-sidebar-heading">
            <div>
              <h3>Your Conversations</h3>
              <p>Messages from HHS support.</p>
            </div>

            <span>{conversations.length}</span>
          </div>

          {loading ? (
            <div className="candidate-messages-status">
              Loading conversations...
            </div>
          ) : conversations.length === 0 ? (
            <div className="candidate-messages-empty">
              <span>✉</span>
              <h4>No conversations yet</h4>
              <p>
                Your HHS conversations will appear here.
              </p>
            </div>
          ) : (
            <div className="candidate-conversation-list">
              {conversations.map((conversation) => (
                <button
                  type="button"
                  key={conversation._id}
                  className={`candidate-conversation-item ${
                    selectedConversation?._id === conversation._id
                      ? "active"
                      : ""
                  }`}
                  onClick={() => setSelectedConversation(conversation)}
                >
                  <div className="candidate-conversation-avatar">
                    H
                  </div>

                  <div className="candidate-conversation-info">
                    <div className="candidate-conversation-top">
                      <h4>HHS Support</h4>

                      <span>
                        {formatDate(conversation.lastMessageAt)}
                      </span>
                    </div>

                    <p>
                      {conversation.lastMessage || "No messages yet"}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Chat Area */}
        <div className="candidate-messages-chat">
          {!selectedConversation ? (
            <div className="candidate-chat-placeholder">
              <span>✉</span>
              <h3>Select a conversation</h3>
              <p>
                Select a conversation to view your messages.
              </p>
            </div>
          ) : (
            <>
              <div className="candidate-chat-header">
                <div className="candidate-conversation-avatar">
                  H
                </div>

                <div>
                  <h3>HHS Support</h3>
                  <p>Official HHS communication</p>
                </div>
              </div>

              <div className="candidate-chat-messages">
                {messagesLoading ? (
                  <div className="candidate-messages-status">
                    Loading messages...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="candidate-chat-placeholder">
                    <p>No messages in this conversation yet.</p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const isMine =
                      message.senderRole === "candidate";

                    return (
                      <div
                        key={message._id}
                        className={`candidate-message-row ${
                          isMine ? "mine" : "theirs"
                        }`}
                      >
                        <div className="candidate-message-bubble">
                          <p>{message.content}</p>

                          <div className="candidate-message-meta">
                            <span>
                              {formatDate(message.createdAt)}
                            </span>

                            {isMine && (
                              <span>
                                {message.isRead ? "✓✓" : "✓"}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {error && (
                <div className="candidate-messages-error">
                  {error}
                </div>
              )}

              <form
                className="candidate-chat-form"
                onSubmit={handleSendMessage}
              >
                <input
                  type="text"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your message..."
                  maxLength={5000}
                  disabled={sending || messagesLoading}
                />

                <button
                  type="submit"
                  disabled={!content.trim() || sending || messagesLoading}
                >
                  {sending ? "Sending..." : "Send"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {!selectedConversation && error && (
        <div className="candidate-messages-error">
          {error}
        </div>
      )}
    </CandidateSectionPage>
  );
}

export default CandidateMessagesPage;
