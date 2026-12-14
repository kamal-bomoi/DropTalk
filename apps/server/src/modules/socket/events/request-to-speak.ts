import { RateLimitError } from "@kamalyb/errors";
import { maxLength, pipe, strictObject } from "valibot";
import { RequiredText } from "../../../utils/schema.js";
import type { Peer } from "../../mediasoup/peer.js";
import { MediasoupRoom } from "../../mediasoup/room.js";
import type { CallbackEvent } from "../types.js";

const COOLDOWN_MS = 5000;

const cooldowns = new WeakMap<Peer, Map<string, number>>();

const RequestToSpeakSchema = strictObject({
  room_id: pipe(
    RequiredText("Room id is required."),
    maxLength(64, "Room id must be at most 64 characters.")
  )
});

export const request_to_speak: CallbackEvent<"request to speak"> = {
  on: "request to speak",
  input: RequestToSpeakSchema,
  invoke: ({ peer, payload, cb }) => {
    const room = MediasoupRoom.find_by_id(payload.room_id);

    let room_cooldowns = cooldowns.get(peer);

    if (!room_cooldowns) {
      room_cooldowns = new Map();
      cooldowns.set(peer, room_cooldowns);
    }

    const now = Date.now();
    const until = room_cooldowns.get(room.id) ?? 0;

    if (until > now)
      throw new RateLimitError(
        "You are requesting too quickly. Wait a moment."
      );

    room.request_speak(peer);

    room_cooldowns.set(room.id, now + COOLDOWN_MS);

    cb();
  }
};
