import { create_store } from "../utils/store";

interface RoomChatDrawer {
  opened: boolean;
  unread: boolean;
  open: () => void;
  close: () => void;
  set_unread: (value: boolean) => void;
}

export const useRoomChatDrawer = create_store<RoomChatDrawer>(
  "RoomChatDrawer",
  (set) => ({
    opened: false,
    unread: false,
    open: () => {
      set((state) => {
        return { opened: true, ...(state.unread && { unread: false }) };
      });
    },
    close: () => {
      set({ opened: false });
    },
    set_unread: (unread) => set({ unread })
  })
);
