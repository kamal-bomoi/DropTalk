import type { User } from "types";
import { describe, expect, it, vi } from "vitest";
import type { TypedSocket } from "../socket/types.js";
import { Peer } from "./peer.js";

const user = (id: string): User => ({ id, display_name: `User ${id}` });

const socket = () =>
  ({ disconnect: vi.fn() }) as unknown as TypedSocket & {
    disconnect: ReturnType<typeof vi.fn>;
  };

describe("Peer.register", () => {
  it("registers a peer that can be found by user id", () => {
    const peer = Peer.register({ user: user("peer-1"), socket: socket() });

    expect(Peer.find_by_id("peer-1")).toBe(peer);
  });

  it("lets the newest connection take over an existing identity", () => {
    const previous_socket = socket();
    const previous = Peer.register({
      user: user("peer-2"),
      socket: previous_socket
    });
    const next = Peer.register({ user: user("peer-2"), socket: socket() });

    expect(previous_socket.disconnect).toHaveBeenCalledWith(true);
    expect(Peer.find_by_id("peer-2")).toBe(next);
    expect(Peer.find_by_id("peer-2")).not.toBe(previous);
  });

  it("does not let a superseded peer remove its replacement", () => {
    const previous = Peer.register({ user: user("peer-3"), socket: socket() });
    const next = Peer.register({ user: user("peer-3"), socket: socket() });

    expect(Peer.remove(previous)).toBe(false);
    expect(Peer.find_by_id("peer-3")).toBe(next);
  });

  it("removes the current peer", () => {
    const peer = Peer.register({ user: user("peer-4"), socket: socket() });

    expect(Peer.remove(peer)).toBe(true);
    expect(Peer.find_by_id("peer-4")).toBeUndefined();
  });
});
