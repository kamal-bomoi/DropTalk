import { maxLength, pipe, strictObject } from "valibot";
import { RequiredText } from "../../../utils/schema.js";
import { Room } from "../../room/room.model.js";
import type { CallbackEvent } from "../types.js";

const RoomAccessSchema = strictObject({
  room_id: pipe(
    RequiredText("Room id is required."),
    maxLength(64, "Room id must be at most 64 characters.")
  )
});

export const room_access: CallbackEvent<"room access"> = {
  on: "room access",
  input: RoomAccessSchema,
  invoke: ({ peer, payload, cb }) => {
    const room = Room.find_by_id_or_fail(payload.room_id);

    cb({
      granted: room.status === "unprotected" || peer.verified_rooms.has(room.id)
    });
  }
};
