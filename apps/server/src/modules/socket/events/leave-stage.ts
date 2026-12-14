import { maxLength, pipe, strictObject } from "valibot";
import { RequiredText } from "../../../utils/schema.js";
import { MediasoupRoom } from "../../mediasoup/room.js";
import type { CallbackEvent } from "../types.js";

const LeaveStageSchema = strictObject({
  room_id: pipe(
    RequiredText("Room id is required."),
    maxLength(64, "Room id must be at most 64 characters.")
  )
});

export const leave_stage: CallbackEvent<"leave stage"> = {
  on: "leave stage",
  input: LeaveStageSchema,
  invoke: ({ peer, payload, cb }) => {
    const room = MediasoupRoom.find_by_id(payload.room_id);

    room.demote(peer);

    cb();
  }
};
