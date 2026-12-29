import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

function sortContacts(list) {
  return [...list].sort((a, b) => {
    const tA = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
    const tB = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
    if (tB !== tA) return tB - tA;
    return (a.name || "").localeCompare(b.name || "");
  });
}

export const fetchMessageContactsThunk = createAsyncThunk(
  "messages/fetchContacts",
  async ({ loadContacts }, { rejectWithValue }) => {
    try {
      const data = await loadContacts();
      return Array.isArray(data) ? data : [];
    } catch (err) {
      return rejectWithValue(err?.message || "Failed to load users.");
    }
  }
);

export const fetchConversationMessagesThunk = createAsyncThunk(
  "messages/fetchMessages",
  async ({ conversationId, loadMessages }, { rejectWithValue }) => {
    try {
      const data = await loadMessages(conversationId);
      return {
        conversationId,
        messages: Array.isArray(data) ? data : [],
      };
    } catch (err) {
      return rejectWithValue(err?.message || "Failed to load messages.");
    }
  }
);

export const sendMessageThunk = createAsyncThunk(
  "messages/sendMessage",
  async ({ contact, content, sendMessage }, { rejectWithValue }) => {
    try {
      const result = await sendMessage({ contact, content });
      const sentMsg = result?.message || null;
      const conversationId =
        result?.conversationId ||
        sentMsg?.conversation ||
        contact.conversationId ||
        null;

      return {
        contactId: contact.id,
        conversationId,
        message: sentMsg,
        fallbackContent: content,
      };
    } catch (err) {
      return rejectWithValue(err?.message || "Failed to send message.");
    }
  }
);

const initialState = {
  contacts: [],
  selectedId: null,
  messages: [],
  search: "",
  loadingContacts: false,
  loadingMessages: false,
  sending: false,
  error: "",
};

const messagesSlice = createSlice({
  name: "messages",
  initialState,
  reducers: {
    setSelectedContactId(state, action) {
      state.selectedId = action.payload || null;
      state.error = "";
    },
    setMessagesSearch(state, action) {
      state.search = action.payload ?? "";
    },
    clearMessagesError(state) {
      state.error = "";
    },
    resetMessagesState() {
      return initialState;
    },
    receiveRealtimeMessage(state, action) {
      const { payload, currentRole, isMatchingActive } = action.payload || {};
      const incoming = payload?.message;
      if (!incoming || !payload?.conversationId) return;

      const targetEntityId =
        payload.conversationType === "admin_company"
          ? payload.companyId
          : payload.candidateId;

      if (isMatchingActive) {
        const alreadyExists = state.messages.some(
          (m) => m._id === incoming._id
        );
        if (!alreadyExists) {
          state.messages.push(incoming);
        }
      }

      const updated = state.contacts.map((c) => {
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

      state.contacts = sortContacts(updated);
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Contacts
      .addCase(fetchMessageContactsThunk.pending, (state, action) => {
        if (!action.meta?.arg?.silent) {
          state.loadingContacts = true;
          state.error = "";
        }
      })
      .addCase(fetchMessageContactsThunk.fulfilled, (state, action) => {
        state.loadingContacts = false;
        const sorted = sortContacts(action.payload);
        state.contacts = sorted;
        if (
          state.selectedId &&
          sorted.some((c) => c.id === state.selectedId)
        ) {
          // keep current selection
        } else {
          state.selectedId = sorted[0]?.id || null;
        }
      })
      .addCase(fetchMessageContactsThunk.rejected, (state, action) => {
        state.loadingContacts = false;
        if (!action.meta?.arg?.silent) {
          state.error = action.payload || "Failed to load users.";
        }
      })

      // Fetch Conversation Messages
      .addCase(fetchConversationMessagesThunk.pending, (state, action) => {
        if (!action.meta?.arg?.silent) {
          state.loadingMessages = true;
          state.error = "";
        }
      })
      .addCase(fetchConversationMessagesThunk.fulfilled, (state, action) => {
        const { conversationId, messages } = action.payload;
        state.loadingMessages = false;
        state.messages = messages;
        state.contacts = state.contacts.map((c) =>
          c.conversationId === conversationId ? { ...c, unreadCount: 0 } : c
        );
      })
      .addCase(fetchConversationMessagesThunk.rejected, (state, action) => {
        state.loadingMessages = false;
        if (!action.meta?.arg?.silent) {
          state.error = action.payload || "Failed to load messages.";
        }
      })

      // Send Message
      .addCase(sendMessageThunk.pending, (state) => {
        state.sending = true;
        state.error = "";
      })
      .addCase(sendMessageThunk.fulfilled, (state, action) => {
        state.sending = false;
        const { contactId, conversationId, message, fallbackContent } =
          action.payload;

        if (message?._id && !state.messages.some((m) => m._id === message._id)) {
          state.messages.push(message);
        }

        state.contacts = sortContacts(
          state.contacts.map((c) =>
            c.id === contactId
              ? {
                  ...c,
                  conversationId: conversationId || c.conversationId,
                  lastMessage: message?.content || fallbackContent,
                  lastMessageAt:
                    message?.createdAt || new Date().toISOString(),
                  unreadCount: 0,
                }
              : c
          )
        );
      })
      .addCase(sendMessageThunk.rejected, (state, action) => {
        state.sending = false;
        state.error = action.payload || "Failed to send message.";
      });
  },
});

export const {
  setSelectedContactId,
  setMessagesSearch,
  clearMessagesError,
  resetMessagesState,
  receiveRealtimeMessage,
} = messagesSlice.actions;

export default messagesSlice.reducer;
