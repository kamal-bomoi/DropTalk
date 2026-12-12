import { Room } from "../../room/room.model.js";
import type { CallbackEvent } from "../types.js";

export const room_access: CallbackEvent<"room access"> = {
  on: "room access",
  input: (s) => ({
    room_id: s.string().max(64)
  }),
  invoke: ({ peer, payload, cb }) => {
    const room = Room.find_by_id_or_fail(payload.room_id);

    cb({
      granted: room.status === "unprotected" || peer.verified_rooms.has(room.id)
    });
  }
};
