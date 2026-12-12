import type { EventError } from "types";
import type { State } from "../types";
import { create_store, type Setter } from "../utils/store";

export type RoomState =
  | "idle"
  | "connecting"
  | "connected"
  | "disconnected"
  | "disconnecting"
  | "closed"
  | "error";

export interface RoomStore {
  state: RoomState;
  active_speakers: Record<string, boolean>;
  error: string | EventError | null;
  warn_message: string | null;
  in_session_at: string | null;
  set_active_speaker: (peer_id: string, speaking: boolean) => void;
  reset: (state?: State<RoomStore>) => void;
  set: Setter<RoomStore>;
}

export const useRoomStore = create_store<RoomStore>("Room", (set) => ({
  state: "idle",
  active_speakers: {},
  error: null,
  warn_message: null,
  in_session_at: null,
  set,

  set_active_speaker: (peer_id, speaking) =>
    set((state) => {
      return {
        active_speakers: {
          ...state.active_speakers,
          [peer_id]: speaking
        }
      };
    }),

  reset: (state) =>
    set({
      state: "disconnected",
      active_speakers: {},
      error: null,
      warn_message: null,
      in_session_at: null,
      ...(state ?? {})
    })
}));
