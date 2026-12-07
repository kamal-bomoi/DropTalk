import type { ChatMessage } from "types";
import type { MediasoupRoom } from "../mediasoup/room.js";

export interface CommandContext {
  room: MediasoupRoom;
  message: ChatMessage;
  args: string[];
}

export interface Command {
  name: string;
  aliases?: string[];
  description: string;
  cooldown_ms: number;
  run: (ctx: CommandContext) => string | undefined;
}
