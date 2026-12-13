import { boolean, strictObject } from "valibot";
import { MediasoupRoom } from "../../mediasoup/room.js";
import { NotInRoomError } from "../errors.js";
import type { Event } from "../types.js";

const ActiveSpeakerSchema = strictObject({
  speaking: boolean()
});

export const active_speaker: Event<"active speaker"> = {
  on: "active speaker",
  input: ActiveSpeakerSchema,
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
