import { MediasoupRoom } from "../../mediasoup/room.js";
import { grant_access } from "../../room/access.js";
import { Room } from "../../room/room.model.js";
import type { CallbackEvent } from "../types.js";

export const create_room: CallbackEvent<"create room"> = {
  on: "create room",
  input: (s) => ({
    name: s.string().min(3),
    description: s.string().optional().max(140).allow(""),
    visibility: s.string().valid("private", "public"),
    password: s.string().optional().min(5).max(128)
  }),
  invoke: async ({ payload, cb, io, peer, socket }) => {
    const room = await Room.create({
      ...payload,
      creator: peer.user
    });

    const msr = await MediasoupRoom.create({
      io,
      doc: room
    });

    grant_access(peer, room);

    const r = {
      ...room.json(),
      members_count: msr.members_count
    };

    if (room.is_public()) socket.broadcast.emit("create room", { room: r });

    cb({
      room: r
    });
  }
};
