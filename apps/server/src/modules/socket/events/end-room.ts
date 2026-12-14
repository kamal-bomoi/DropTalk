import { NotAuthorizedError } from "@kamalyb/errors";
import { maxLength, pipe, strictObject } from "valibot";
import { RequiredText } from "../../../utils/schema.js";
import { MediasoupRoom } from "../../mediasoup/room.js";
import { NotInRoomError } from "../errors.js";
import type { CallbackEvent } from "../types.js";

const EndRoomSchema = strictObject({
  room_id: pipe(
    RequiredText("Room id is required."),
    maxLength(64, "Room id must be at most 64 characters.")
  )
});

export const end_room: CallbackEvent<"end room"> = {
  on: "end room",
  input: EndRoomSchema,
  invoke: ({ peer, payload, cb }) => {
    const room = MediasoupRoom.find_by_id(payload.room_id);

    if (peer.active_room_id !== room.id || !room.has(peer.user.id))
      throw new NotInRoomError();

    if (!room.is_host(peer.user.id))
      throw new NotAuthorizedError("Only the host can end the room.");

    room.end();

    cb();
  }
};
