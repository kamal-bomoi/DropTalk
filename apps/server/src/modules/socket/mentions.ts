import type { User } from "types";

/**
 * Finds `@Display Name` mentions in a chat message and returns the mentioned
 * users. Names are matched case-insensitively, with longer names taking
 * precedence so `@Sam Doe` is not also treated as `@Sam`.
 */
export function find_mentions(content: string, users: User[]): User[] {
  const users_by_name = new Map<string, User[]>();

  for (const user of users) {
    const name = user.display_name.trim();

    if (!name) continue;

    const key = name.toLowerCase();
    const existing = users_by_name.get(key);

    if (existing) existing.push(user);
    else users_by_name.set(key, [user]);
  }

  if (!users_by_name.size) return [];

  const names = Array.from(users_by_name.keys())
    .sort((a, b) => b.length - a.length)
    .map(escape_regex)
    .join("|");

  const pattern = new RegExp(
    `(?<![A-Za-z0-9])@(${names})(?![A-Za-z0-9])`,
    "gi"
  );
  const found = new Map<string, User>();

  for (const match of content.matchAll(pattern)) {
    const name = match[1]?.toLowerCase();

    if (!name) continue;

    for (const user of users_by_name.get(name) ?? []) found.set(user._id, user);
  }

  return Array.from(found.values());
}

function escape_regex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
