import { ValidationError } from "@kamalyb/errors";
import { nanoid } from "nanoid";
import type { ChatMessage, User } from "types";
import { CHAT_TEXT_LIMIT } from "../../../utils/constants.js";
import { handle_command } from "../../bot/bot.js";
import { MediasoupRoom } from "../../mediasoup/room.js";
import { NotInRoomError } from "../errors.js";
import { find_mentions } from "../mentions.js";
import type { Event } from "../types.js";

const WHISPER_RECIPIENTS_LIMIT = 8;

export const chat_message: Event<"chat message"> = {
  on: "chat message",
  input: (s) => ({
    content: s.string().max(CHAT_TEXT_LIMIT),
    whisper_to: s
      .array()
      .items(s.string().max(64))
      .min(1)
      .max(WHISPER_RECIPIENTS_LIMIT)
      .optional()
  }),
  invoke: ({ peer, payload, io }) => {
    if (!peer.active_room_id) throw new NotInRoomError();

    const room = MediasoupRoom.find_by_id_safe(peer.active_room_id);
    const whisper = payload.whisper_to !== undefined;

    if (whisper && !room)
      throw new ValidationError("You are no longer in this room.");

    const recipients: User[] =
      whisper && room
        ? (payload.whisper_to ?? [])
            .filter((id) => id !== peer.user.id && room.has(id))
            .map((id) => room.peers.get(id)!.user)
        : [];

    if (whisper && !recipients.length)
      throw new ValidationError("Select someone in the room to whisper to.");

    const mentions = room
      ? find_mentions(
          payload.content,
          room.find_peers().map((room_peer) => room_peer.user)
        )
      : [];

    const message: ChatMessage = {
      id: nanoid(8),
      content: payload.content,
      creator: peer.user,
      created_at: new Date().toISOString(),
      mentions,
      whisper_to: whisper ? recipients : undefined
    };

    if (whisper) {
      const allowed = new Set([peer.user.id, ...recipients.map((u) => u.id)]);

      for (const room_peer of room!.find_peers()) {
        if (allowed.has(room_peer.user.id))
          room_peer.notify("chat message", [{ message }]);
      }

      // Whispers are private: the bot must not react publicly to them.
      return;
    }

    io.to(peer.active_room_id).emit("chat message", { message });

    if (room) handle_command({ io, room, message });
  }
};
