import { create_store } from "../utils/store";

interface RoomChatComposeStore {
  whisper: boolean;
  recipient_id: string | null;
  focus_token: number;
  toggle_whisper: () => void;
  stop_whisper: () => void;
  set_recipient: (recipient_id: string | null) => void;
  reply_to: (recipient_id: string) => void;
  reset: () => void;
}

export const useRoomChatCompose = create_store<RoomChatComposeStore>(
  "RoomChatCompose",
  (set) => ({
    whisper: false,
    recipient_id: null,
    focus_token: 0,
    toggle_whisper: () =>
      set((state) => ({
        whisper: !state.whisper,
        recipient_id: state.whisper ? null : state.recipient_id,
        focus_token: state.focus_token + 1
      })),
    stop_whisper: () => set({ whisper: false, recipient_id: null }),
    set_recipient: (recipient_id) => set({ recipient_id }),
    reply_to: (recipient_id) =>
      set((state) => ({
        whisper: true,
        recipient_id,
        focus_token: state.focus_token + 1
      })),
    reset: () => set({ whisper: false, recipient_id: null, focus_token: 0 })
  })
);
