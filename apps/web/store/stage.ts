import type { RoomMode, RoomRole, User } from "types";
import { create_store, type Setter } from "../utils/store";

interface StageStore {
  mode: RoomMode;
  role: RoomRole;
  host_id: string | null;
  peer_roles: Record<string, RoomRole>;
  requesting: boolean;
  pending_requests: User[];
  host_present: boolean;
  set: Setter<StageStore>;
  set_role: (peer_id: string, role: RoomRole) => void;
  set_self_role: (role: RoomRole) => void;
  set_requests: (users: User[]) => void;
  add_request: (user: User) => void;
  remove_request: (peer_id: string) => void;
  reset: () => void;
}

const initial: Omit<
  StageStore,
  | "set"
  | "set_role"
  | "set_self_role"
  | "set_requests"
  | "add_request"
  | "remove_request"
  | "reset"
> = {
  mode: "open",
  role: "speaker",
  host_id: null,
  peer_roles: {},
  requesting: false,
  pending_requests: [],
  host_present: true
};

export const useStageStore = create_store<StageStore>("Stage", (set) => ({
  ...initial,
  set,

  set_role: (peer_id, role) =>
    set((state) => ({
      peer_roles: {
        ...state.peer_roles,
        [peer_id]: role
      }
    })),

  set_self_role: (role) => set({ role }),

  set_requests: (users) => set({ pending_requests: users }),

  add_request: (user) =>
    set((state) =>
      state.pending_requests.some((request) => request.id === user.id)
        ? state
        : { pending_requests: [...state.pending_requests, user] }
    ),

  remove_request: (peer_id) =>
    set((state) => ({
      pending_requests: state.pending_requests.filter(
        (request) => request.id !== peer_id
      )
    })),

  reset: () => set({ ...initial })
}));
