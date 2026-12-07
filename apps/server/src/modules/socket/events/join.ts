import { MediasoupRoom } from "../../mediasoup/room.js";
import { require_access } from "../../room/access.js";
import { Room } from "../../room/room.model.js";
import type { CallbackEvent } from "../types.js";

export const handler: CallbackEvent<"join"> = {
  on: "join",
  input: (s) => ({
    room_id: s.string().max(64),
    rtp_capabilities: s.anyobject()
  }),
  invoke: async ({ peer, payload, socket, cb }) => {
    if (peer.active_room_id)
      throw new Error(
        peer.active_room_id === payload.room_id
          ? "You are already in this room."
          : "You are in another room."
      );

    const doc = Room.findbyidorfail(payload.room_id);

    require_access(peer, doc);

    const room = MediasoupRoom.findbyid(payload.room_id);

    if (room.has(peer.user._id))
      throw new Error("You are already in this room.");

    peer.rtp_capabilities = payload.rtp_capabilities;
    room.join(peer);

    socket.join(room.id);
    peer.active_room_id = room.id;

    const peers = room.findpeers({ except: peer.user._id });

    for (const otherpeer of peers)
      for (const producer of otherpeer.producers.values())
        await room.createconsumer({
          consumer_peer: peer,
          producer_peer: otherpeer,
          producer
        });

    socket.to(payload.room_id).emit("new peer", { peer: peer.user });

    cb({ peers: Array.from(peers.values()).map((peer) => peer.user) });
  }
};
