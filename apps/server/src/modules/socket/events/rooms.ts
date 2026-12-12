import { MediasoupRoom } from "../../mediasoup/room.js";
import { Room } from "../../room/room.model.js";
import type { CallbackEvent } from "../types.js";

export const rooms: CallbackEvent<"rooms"> = {
  on: "rooms",
  invoke: async ({ cb }) => {
    const rooms = Room.find().map((room) => ({
      ...room.json(),
      members_count: MediasoupRoom.find_by_id_safe(room.id)?.members_count ?? 0
    }));

    cb({ rooms });
  }
};
