import { nanoid } from "nanoid";
import type { ChatMessage } from "types";
import { logger } from "../../lib/logger.js";
import { CHAT_TEXT_LIMIT } from "../../utils/constants.js";
import type { MediasoupRoom } from "../mediasoup/room.js";
import { find_mentions } from "../socket/mentions.js";
import type { TypedIO } from "../socket/types.js";
import { commands } from "./commands.js";
import { BOT_USER } from "./identity.js";

const command_prefix = "!";
const whitespace_pattern = /\s+/;

const cooldowns = new WeakMap<MediasoupRoom, Map<string, number>>();

export function handle_command({
  io,
  room,
  message
}: {
  io: TypedIO;
  room: MediasoupRoom;
  message: ChatMessage;
}): void {
  if (message.creator.is_bot) return;

  const content = message.content.trim();

  if (!content.startsWith(command_prefix)) return;

  const [raw_name, ...args] = content
    .slice(command_prefix.length)
    .split(whitespace_pattern);

  if (!raw_name) return;

  const command = commands.get(raw_name.toLowerCase());

  if (!command) return;

  const now = Date.now();
  const room_cooldowns = get_cooldowns(room);
  const key = `${message.creator._id}:${command.name}`;

  if ((room_cooldowns.get(key) ?? 0) > now) return;

  room_cooldowns.set(key, now + command.cooldown_ms);

  try {
    const reply = command.run({ room, message, args });

    if (reply) emit({ io, room, content: reply });
  } catch (error) {
    logger.error(error instanceof Error ? error : new Error(String(error)), {
      extra: {
        command: command.name,
        room_id: room.id,
        user: message.creator
      }
    });
  }
}

function get_cooldowns(room: MediasoupRoom): Map<string, number> {
  let room_cooldowns = cooldowns.get(room);

  if (!room_cooldowns) {
    room_cooldowns = new Map();
    cooldowns.set(room, room_cooldowns);
  }

  return room_cooldowns;
}

function emit({
  io,
  room,
  content
}: {
  io: TypedIO;
  room: MediasoupRoom;
  content: string;
}): void {
  const text = content.trim().slice(0, CHAT_TEXT_LIMIT);

  if (!text) return;

  const message: ChatMessage = {
    _id: nanoid(8),
    content: text,
    creator: BOT_USER,
    created_at: new Date().toISOString(),
    mentions: find_mentions(
      text,
      room.findpeers().map((peer) => peer.user)
    )
  };

  io.to(room.id).emit("chat message", { message });
}
