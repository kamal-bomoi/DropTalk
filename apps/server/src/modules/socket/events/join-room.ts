import { MediasoupRoom } from "../../mediasoup/room.js";
import { require_access } from "../../room/access.js";
import { Room } from "../../room/room.model.js";
import type { CallbackEvent } from "../types.js";

export const join_room: CallbackEvent<"join"> = {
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

    const doc = Room.find_by_id_or_fail(payload.room_id);

    require_access(peer, doc);

    const room = MediasoupRoom.find_by_id(payload.room_id);

    if (room.has(peer.user.id))
      throw new Error("You are already in this room.");

    peer.rtp_capabilities = payload.rtp_capabilities;
    room.join(peer);

    socket.join(room.id);
    peer.active_room_id = room.id;

    const peers = room.find_peers({ except: peer.user.id });

    for (const otherpeer of peers)
      for (const producer of otherpeer.producers.values())
        await room.create_consumer({
          consumer_peer: peer,
          producer_peer: otherpeer,
          producer
        });

    socket.to(payload.room_id).emit("new peer", { peer: peer.user });

    cb({ peers: Array.from(peers.values()).map((peer) => peer.user) });
  }
};
