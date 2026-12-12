import { MediasoupRoom } from "../../mediasoup/room.js";
import { NotInRoomError } from "../errors.js";
import type { Event } from "../types.js";

export const active_speaker: Event<"active speaker"> = {
  on: "active speaker",
  input: (s) => ({
    speaking: s.boolean()
  }),
  invoke: ({ peer, payload, io }) => {
    if (!peer.active_room_id) return;

    const room = MediasoupRoom.find_by_id(peer.active_room_id);

    if (!room.has(peer.user.id)) throw new NotInRoomError();

    io.to(room.id).emit("active speaker", {
      peer_id: peer.user.id,
      speaking: payload.speaking
    });
  }
};
