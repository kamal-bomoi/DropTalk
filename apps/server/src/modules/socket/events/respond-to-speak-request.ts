import { boolean, maxLength, pipe, strictObject } from "valibot";
import { RequiredText } from "../../../utils/schema.js";
import { MediasoupRoom } from "../../mediasoup/room.js";
import type { CallbackEvent } from "../types.js";

const RespondToSpeakRequestSchema = strictObject({
  room_id: pipe(
    RequiredText("Room id is required."),
    maxLength(64, "Room id must be at most 64 characters.")
  ),
  peer_id: pipe(
    RequiredText("Peer id is required."),
    maxLength(64, "Peer id must be at most 64 characters.")
  ),
  approve: boolean()
});

export const respond_to_speak_request: CallbackEvent<"respond to speak request"> =
  {
    on: "respond to speak request",
    input: RespondToSpeakRequestSchema,
    invoke: ({ peer, payload, cb }) => {
      const room = MediasoupRoom.find_by_id(payload.room_id);

      room.resolve_speak_request({
        actor_id: peer.user.id,
        target_id: payload.peer_id,
        approve: payload.approve
      });

      cb();
    }
  };
