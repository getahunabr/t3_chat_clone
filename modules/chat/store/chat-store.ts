import { create } from "zustand";

export const useChatStore = create((set, get) => ({
  chats: [],
  messages: [],
  activeChatId: null,
  triggeredChats: new Set(),

  setChats: (chats) => set({ chats }),
  setActiveChatId: (chatId) => set({ activeChatId: chatId }),
  setMessages: (messages) => set({ messages }),

  // addchats

  addChat: (chat) => set({ chats: [chat, ...get().chats] }),

  // append new message
  addMessage: (message) => set({ messages: [...get().messages, message] }),

  // clear Messages

  clearMessage: () => set({ messages: [] }),

  markChatAsTriggered: (chatId) => {
    const triggered = new Set(get().triggeredChats);
    triggered.add(chatId);
    set({ triggeredChats: triggered });
  },

  hasChatBeenTriggered: (chatId) => {
    return get().triggeredChats.has(chatId);
  },
}));
