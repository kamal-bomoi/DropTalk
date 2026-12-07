import { nanoid } from "nanoid";
import type { ChatMessage } from "types";
import { CHAT_TEXT_LIMIT } from "../../../utils/constants.js";
import { handle_command } from "../../bot/bot.js";
import { MediasoupRoom } from "../../mediasoup/room.js";
import { NotInRoomError } from "../errors.js";
import { find_mentions } from "../mentions.js";
import type { Event } from "../types.js";

export const handler: Event<"chat message"> = {
  on: "chat message",
  input: (s) => ({
    content: s.string().max(CHAT_TEXT_LIMIT)
  }),
  invoke: ({ peer, payload, io }) => {
    if (!peer.active_room_id) throw new NotInRoomError();

    const room = MediasoupRoom.findbyidsafe(peer.active_room_id);
    const mentions = room
      ? find_mentions(
          payload.content,
          room.findpeers().map((room_peer) => room_peer.user)
        )
      : [];

    const message: ChatMessage = {
      _id: nanoid(8),
      content: payload.content,
      creator: peer.user,
      created_at: new Date().toISOString(),
      mentions
    };

    io.to(peer.active_room_id).emit("chat message", { message });

    if (room) handle_command({ io, room, message });
  }
};
