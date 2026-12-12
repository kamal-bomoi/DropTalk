import type { ChatMessage } from "types";
import { CHAT_MESSAGES_LIMIT } from "../utils/constants";
import { create_store } from "../utils/store";

interface ChatStore {
  messages: ChatMessage[];
  add: (message: ChatMessage) => void;
  reset: () => void;
}

export const useRoomChatStore = create_store<ChatStore>("RoomChat", (set) => ({
  messages: [],
  add: (message) =>
    set((state) => {
      return {
        messages: [...state.messages.slice(-CHAT_MESSAGES_LIMIT + 1), message]
      };
    }),

  reset: () => set({ messages: [] })
}));
