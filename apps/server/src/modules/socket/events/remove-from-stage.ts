import { maxLength, pipe, strictObject } from "valibot";
import { RequiredText } from "../../../utils/schema.js";
import { MediasoupRoom } from "../../mediasoup/room.js";
import type { CallbackEvent } from "../types.js";

const RemoveFromStageSchema = strictObject({
  room_id: pipe(
    RequiredText("Room id is required."),
    maxLength(64, "Room id must be at most 64 characters.")
  ),
  peer_id: pipe(
    RequiredText("Peer id is required."),
    maxLength(64, "Peer id must be at most 64 characters.")
  )
});

export const remove_from_stage: CallbackEvent<"remove from stage"> = {
  on: "remove from stage",
  input: RemoveFromStageSchema,
  invoke: ({ peer, payload, cb }) => {
    const room = MediasoupRoom.find_by_id(payload.room_id);

    room.remove_from_stage({
      actor_id: peer.user.id,
      target_id: payload.peer_id
    });

    cb();
  }
};
