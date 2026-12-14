import { maxLength, optional, pipe, strictObject, string, trim } from "valibot";
import { AnyObjectSchema, RequiredText } from "../../../utils/schema.js";
import { MediasoupRoom } from "../../mediasoup/room.js";
import { require_access } from "../../room/access.js";
import { Room } from "../../room/room.model.js";
import type { CallbackEvent } from "../types.js";

const JoinRoomSchema = strictObject({
  room_id: pipe(
    RequiredText("Room id is required."),
    maxLength(64, "Room id must be at most 64 characters.")
  ),
  rtp_capabilities: AnyObjectSchema("RTP capabilities must be an object."),
  host_key: optional(
    pipe(
      string(),
      trim(),
      maxLength(64, "Host key must be at most 64 characters.")
    )
  )
});

export const join_room: CallbackEvent<"join"> = {
  on: "join",
  input: JoinRoomSchema,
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

    const reclaimed = room.reclaim_host(peer, payload.host_key);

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

    socket.to(payload.room_id).emit("new peer", {
      peer: peer.user,
      role: room.role_of(peer.user.id)
    });

    const requests = room.is_host(peer.user.id)
      ? Array.from(room.speak_requests.keys()).flatMap((id) => {
          const user = room.peers.get(id)?.user;

          return user ? [user] : [];
        })
      : undefined;

    cb({
      peers: peers.map((other) => ({
        user: other.user,
        role: room.role_of(other.user.id)
      })),
      role: room.role_of(peer.user.id),
      host_id: room.creator_id,
      host_present: room.host_present,
      requests,
      reclaimed
    });
  }
};
