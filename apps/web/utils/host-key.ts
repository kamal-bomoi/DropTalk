/**
 * The anonymous user id is minted per page load, so the only way a host can
 * reclaim their room after a reload or a closed tab is a per-room bearer key.
 * It is stored locally and sent with `join`; it is never broadcast to others.
 */
const PREFIX = "droptalk:host-key:";

const key_for = (room_id: string) => `${PREFIX}${room_id}`;

export const get_host_key = (room_id: string): string | undefined => {
  if (typeof localStorage === "undefined") return undefined;

  try {
    return localStorage.getItem(key_for(room_id)) ?? undefined;
  } catch {
    return undefined;
  }
};

export const set_host_key = (room_id: string, host_key: string): void => {
  if (typeof localStorage === "undefined") return;

  try {
    localStorage.setItem(key_for(room_id), host_key);
  } catch {
    // Private mode or a full quota: the room still works, just without reclaim.
  }
};

export const clear_host_key = (room_id: string): void => {
  if (typeof localStorage === "undefined") return;

  try {
    localStorage.removeItem(key_for(room_id));
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
};
