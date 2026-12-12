import { produce } from "immer";
import type { User } from "types";
import { create_store } from "../utils/store";

interface PeerStore {
  peers: Record<string, User>;
  add: (peer: User) => void;
  remove: (peer_id: string) => void;
  reset: () => void;
}

export const usePeerStore = create_store<PeerStore>("Peer", (set) => ({
  peers: {},
  add: (peer) =>
    set((state) => {
      return {
        peers: {
          ...state.peers,
          [peer.id]: peer
        }
      };
    }),

  remove: (peer_id) =>
    set((state) =>
      produce(state, (draft) => {
        delete draft.peers[peer_id];
      })
    ),

  reset: () => set({ peers: {} })
}));
