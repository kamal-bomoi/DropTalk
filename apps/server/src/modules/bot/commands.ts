import { CHAT_TEXT_LIMIT } from "../../utils/constants.js";
import { BOT_USER } from "./identity.js";
import type { Command, CommandContext } from "./types.js";

const leading_at = /^@+/;

const eight_ball_answers = [
  "It is certain.",
  "Without a doubt.",
  "Yes, definitely.",
  "You may rely on it.",
  "As I see it, yes.",
  "Most likely.",
  "Outlook good.",
  "Yes.",
  "Signs point to yes.",
  "Reply hazy, try again.",
  "Ask again later.",
  "Better not tell you now.",
  "Cannot predict now.",
  "Concentrate and ask again.",
  "Don't count on it.",
  "My reply is no.",
  "My sources say no.",
  "Outlook not so good.",
  "Very doubtful."
];

const help: Command = {
  name: "commands",
  aliases: ["help", "cmd"],
  description: "List the available commands.",
  cooldown_ms: 2000,
  run: () =>
    `Commands: ${command_list.map((command) => `!${command.name}`).join(" · ")}`
};

const here: Command = {
  name: "here",
  aliases: ["users"],
  description: "List everyone currently in the room.",
  cooldown_ms: 3000,
  run: ({ room }) => list_here(room)
};

const uptime: Command = {
  name: "uptime",
  description: "Show how long the current room session has been active.",
  cooldown_ms: 3000,
  run: ({ room }) => {
    if (!room.in_session_at) return "Room is just getting started.";

    return `Room active for ${format_duration(
      Date.now() - room.in_session_at.getTime()
    )}.`;
  }
};

const room_info: Command = {
  name: "room",
  description: "Show the room name, visibility, creator, and member count.",
  cooldown_ms: 5000,
  run: ({ room }) => {
    const info = room.info;
    const status =
      info.status === "protected"
        ? `${info.visibility}, protected`
        : info.visibility;

    return truncate(
      `${info.name} · ${status} · by ${info.creator.display_name} · ${room.members_count} in room`
    );
  }
};

const whois: Command = {
  name: "whois",
  description: "Look up whether someone is in the room.",
  cooldown_ms: 3000,
  run: ({ room, args }) => {
    const query = args.join(" ").trim().replace(leading_at, "").trim();

    if (!query) return "Usage: !whois <display name>";

    if (query.toLowerCase() === BOT_USER.display_name.toLowerCase())
      return `${BOT_USER.display_name} is the room bot.`;

    const matches = room
      .find_peers()
      .map((peer) => peer.user)
      .filter(
        (user) =>
          !user.is_bot &&
          user.display_name.toLowerCase() === query.toLowerCase()
      );

    if (!matches.length) return truncate(`No one named "${query}" is here.`);

    if (matches.length === 1)
      return truncate(`${matches[0]?.display_name ?? query} is in this room.`);

    return `${matches.length} people named "${query}" are here.`;
  }
};

const eight_ball: Command = {
  name: "8ball",
  description: "Ask the magic 8-ball a question.",
  cooldown_ms: 5000,
  run: ({ message, args }) => {
    const question = args.join(" ").trim();

    if (!question) return "Ask a question: !8ball should I order pizza?";

    const answer =
      eight_ball_answers[
        Math.floor(Math.random() * eight_ball_answers.length)
      ] ?? "Ask again later.";

    return truncate(
      `@${message.creator.display_name} the 8-ball says: ${answer}`
    );
  }
};

const command_list: Command[] = [
  help,
  here,
  uptime,
  room_info,
  whois,
  eight_ball
];

export const commands = new Map<string, Command>();

for (const command of command_list) {
  commands.set(command.name, command);

  for (const alias of command.aliases ?? []) commands.set(alias, command);
}

function list_here(room: CommandContext["room"]): string {
  const names = room
    .find_peers()
    .map((peer) => peer.user)
    .filter((user) => !user.is_bot)
    .map((user) => user.display_name)
    .sort((a, b) => a.localeCompare(b));

  if (names.length <= 1) return "You're the only one here.";

  const prefix = `${names.length} in room: `;
  const chosen: string[] = [];

  for (const name of names) {
    const remaining = names.length - chosen.length - 1;
    const candidate = `${prefix}${[...chosen, name].join(", ")}${
      remaining > 0 ? ` and ${remaining} more` : ""
    }`;

    if (candidate.length > CHAT_TEXT_LIMIT) break;

    chosen.push(name);
  }

  if (!chosen.length) return truncate(`${prefix}${names[0] ?? ""}`);

  const remaining = names.length - chosen.length;

  return `${prefix}${chosen.join(", ")}${
    remaining > 0 ? ` and ${remaining} more` : ""
  }`;
}

function format_duration(ms: number): string {
  const total_seconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total_seconds / 3600);
  const minutes = Math.floor((total_seconds % 3600) / 60);
  const seconds = total_seconds % 60;

  if (hours) return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
  if (minutes) return `${minutes}m`;

  return `${seconds}s`;
}

function truncate(value: string): string {
  if (value.length <= CHAT_TEXT_LIMIT) return value;

  return `${value.slice(0, CHAT_TEXT_LIMIT - 1)}…`;
}
