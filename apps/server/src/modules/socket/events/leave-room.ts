import { MediasoupRoom } from "../../mediasoup/room.js";
import type { CallbackEvent } from "../types.js";

export const leave_room: CallbackEvent<"leave"> = {
  on: "leave",
  invoke: ({ peer, cb }) => {
    if (!peer.active_room_id) return cb();

    const rid = peer.active_room_id;
    const room = MediasoupRoom.find_by_id(rid);

    room.leave(peer);

    cb();
  }
};
