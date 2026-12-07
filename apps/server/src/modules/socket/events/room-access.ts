import { Room } from "../../room/room.model.js";
import type { CallbackEvent } from "../types.js";

export const handler: CallbackEvent<"room access"> = {
  on: "room access",
  input: (s) => ({
    room_id: s.string().max(64)
  }),
  invoke: ({ peer, payload, cb }) => {
    const room = Room.findbyidorfail(payload.room_id);

    cb({
      granted:
        room.status === "unprotected" || peer.verified_rooms.has(room._id)
    });
  }
};
