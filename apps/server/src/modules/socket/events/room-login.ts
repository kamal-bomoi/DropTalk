import { BadRequestError, RateLimitError } from "@kamalyb/errors";
import type { Peer } from "../../mediasoup/peer.js";
import { grant_access } from "../../room/access.js";
import { Room } from "../../room/room.model.js";
import type { CallbackEvent } from "../types.js";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 30_000;

const attempts = new WeakMap<
  Peer,
  Map<string, { count: number; reset_at: number }>
>();

const bucket = (peer: Peer, room_id: string) => {
  let rooms = attempts.get(peer);

  if (!rooms) {
    rooms = new Map();
    attempts.set(peer, rooms);
  }

  const now = Date.now();
  let entry = rooms.get(room_id);

  if (!entry || now >= entry.reset_at) {
    entry = { count: 0, reset_at: now + WINDOW_MS };
    rooms.set(room_id, entry);
  }

  return { rooms, entry };
};

export const room_login: CallbackEvent<"room login"> = {
  on: "room login",
  input: (s) => ({
    room_id: s.string().max(64),
    password: s.string().min(1).max(128)
  }),
  invoke: async ({ payload, cb, peer }) => {
    const room = Room.find_by_id_or_fail(payload.room_id);

    if (room.status === "unprotected") {
      grant_access(peer, room);

      return cb({ ok: true });
    }

    const { rooms, entry } = bucket(peer, room.id);

    if (entry.count >= MAX_ATTEMPTS)
      throw new RateLimitError(
        "Too many password attempts. Try again shortly."
      );

    entry.count++;

    if (!(await room.verify_password(payload.password)))
      throw new BadRequestError("Incorrect password.");

    rooms.delete(room.id);
    grant_access(peer, room);

    cb({ ok: true });
  }
};
