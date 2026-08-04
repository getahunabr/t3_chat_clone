import { create } from "zustand";
import type { Chat, Message } from "@prisma/client";

export type ChatWithMessages = Chat & { messages: Message[] };

interface ChatStore {
  chats: ChatWithMessages[];
  messages: Message[];
  activeChatId: string | null;
  triggeredChats: Set<string>;

  setChats: (chats: ChatWithMessages[]) => void;
  setActiveChatId: (chatId: string | null) => void;
  setMessages: (messages: Message[]) => void;

  addChat: (chat: ChatWithMessages) => void;
  addMessage: (message: Message) => void;
  clearMessage: () => void;

  markChatAsTriggered: (chatId: string) => void;
  hasChatBeenTriggered: (chatId: string) => boolean;
}

export const useChatStore = create<ChatStore>()((set, get) => ({
  chats: [],
  messages: [],
  activeChatId: null,
  triggeredChats: new Set<string>(),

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
