import type { User } from "types";
import { is_valid_display_name } from "../utils/display-name";
import { create_store } from "../utils/store";

export const REMEMBER_ME_KEY = "remember me:v2";

/**
 * The user id is only meaningful for the lifetime of a server session: rooms,
 * chat and media state all live in memory. We therefore mint it per page load
 * and never persist it. "Remember me" only remembers the display name.
 */
const ME_KEY = "@me";

interface StoredUser {
  display_name: string;
}

interface UserStore {
  user: User | null;
  load: (display_name: string, remember: boolean) => void;
  update: (display_name: string, remember: boolean) => void;
}

const mint_id = () => crypto.randomUUID().replace(/-/g, "");

export const useUserStore = create_store<UserStore>("User", (set) => ({
  user: initial(),

  load: (display_name, remember) =>
    set(() => {
      const user: User = { id: mint_id(), display_name };

      persist_user(user, remember);

      return { user };
    }),

  update: (display_name, remember) =>
    set((state) => {
      if (!state.user) throw new Error("Thou shalt not");

      const user: User = { id: state.user.id, display_name };

      persist_user(user, remember);

      return { user };
    })
}));

function persist_user(user: User, remember: boolean) {
  if (typeof localStorage === "undefined") return;

  localStorage.setItem(REMEMBER_ME_KEY, JSON.stringify(remember));

  if (remember)
    localStorage.setItem(
      ME_KEY,
      JSON.stringify({ display_name: user.display_name } satisfies StoredUser)
    );
  else localStorage.removeItem(ME_KEY);
}

function initial(): User | null {
  if (typeof localStorage === "undefined") return null;

  if (localStorage.getItem(REMEMBER_ME_KEY) !== "true") return null;

  const display_name = read_display_name(ME_KEY);

  if (!display_name) return null;

  return { id: mint_id(), display_name };
}

function read_display_name(key: string): string | null {
  const raw = localStorage.getItem(key);

  if (!raw) return null;

  try {
    const stored = JSON.parse(raw) as Partial<StoredUser>;

    if (typeof stored.display_name !== "string") return null;

    const display_name = stored.display_name.trim();

    // Ignore names that would now be rejected by the server, so the user is
    // sent to the entry page instead of hitting a failed connection.
    if (!is_valid_display_name(display_name)) return null;

    return display_name;
  } catch {
    return null;
  }
}
