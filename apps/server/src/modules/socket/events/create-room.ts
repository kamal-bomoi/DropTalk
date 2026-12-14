import {
  maxLength,
  minLength,
  optional,
  picklist,
  pipe,
  strictObject,
  string,
  trim
} from "valibot";
import { RequiredText } from "../../../utils/schema.js";
import { MediasoupRoom } from "../../mediasoup/room.js";
import { grant_access } from "../../room/access.js";
import { Room } from "../../room/room.model.js";
import type { CallbackEvent } from "../types.js";

const CreateRoomSchema = strictObject({
  name: pipe(
    RequiredText("Room name is required."),
    minLength(3, "Room name must be at least 3 characters.")
  ),
  description: optional(
    pipe(
      string(),
      trim(),
      maxLength(140, "Description must be at most 140 characters.")
    )
  ),
  visibility: pipe(
    string(),
    trim(),
    picklist(["private", "public"], "Visibility must be private or public.")
  ),
  mode: optional(
    pipe(
      string(),
      trim(),
      picklist(["open", "stage"], "Mode must be open or stage.")
    )
  ),
  password: optional(
    pipe(
      RequiredText("Password is required."),
      minLength(5, "Password must be at least 5 characters."),
      maxLength(128, "Password must be at most 128 characters.")
    )
  )
});

export const create_room: CallbackEvent<"create room"> = {
  on: "create room",
  input: CreateRoomSchema,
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
      room: r,
      host_key: room.host_key
    });
  }
};
