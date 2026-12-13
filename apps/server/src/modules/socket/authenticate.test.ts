import { NotAuthorizedError } from "@kamalyb/errors";
import type { User } from "types";
import { describe, expect, it, vi } from "vitest";
import { authenticate } from "./authenticate.js";
import type { TypedSocket } from "./types.js";

const valid: User = { id: "a1b2c3d4e5f6", display_name: "Alex" };

function run({
  auth,
  query
}: {
  auth?: Record<string, unknown>;
  query?: Record<string, unknown>;
} = {}) {
  const socket = {
    data: {} as Partial<{ user: User }>,
    handshake: { auth: auth ?? {}, query: query ?? {} }
  };
  const next = vi.fn();

  authenticate(socket as unknown as TypedSocket, next);

  return { socket, next };
}

function expect_rejection(next: ReturnType<typeof vi.fn>) {
  expect(next).toHaveBeenCalledTimes(1);
  expect(next.mock.calls[0]?.[0]).toBeInstanceOf(NotAuthorizedError);
}

describe("authenticate", () => {
  it("accepts a valid user from the handshake auth payload", () => {
    const { socket, next } = run({ auth: { "@me": JSON.stringify(valid) } });

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0]?.length).toBe(0);
    expect(socket.data.user).toEqual(valid);
  });

  it("reads identity from auth, never from the query string", () => {
    const { next } = run({ query: { "@me": JSON.stringify(valid) } });

    expect_rejection(next);
  });

  it("prefers the auth payload over a stale query value", () => {
    const other: User = { id: "ffffffffffff", display_name: "Other" };
    const { socket, next } = run({
      auth: { "@me": JSON.stringify(valid) },
      query: { "@me": JSON.stringify(other) }
    });

    expect(next.mock.calls[0]?.length).toBe(0);
    expect(socket.data.user).toEqual(valid);
  });

  it("rejects a missing identity", () => {
    expect_rejection(run().next);
  });

  it("rejects an empty identity", () => {
    expect_rejection(run({ auth: { "@me": "" } }).next);
  });

  it("rejects a non-string identity", () => {
    expect_rejection(run({ auth: { "@me": valid } }).next);
  });

  it("rejects malformed JSON", () => {
    expect_rejection(run({ auth: { "@me": "{not json" } }).next);
  });

  it("rejects unexpected fields", () => {
    expect_rejection(
      run({ auth: { "@me": JSON.stringify({ ...valid, is_bot: true }) } }).next
    );
  });

  it("rejects a missing display name", () => {
    expect_rejection(
      run({ auth: { "@me": JSON.stringify({ id: valid.id }) } }).next
    );
  });

  it("rejects a display name below the minimum length", () => {
    expect_rejection(
      run({ auth: { "@me": JSON.stringify({ ...valid, display_name: "Al" }) } })
        .next
    );
  });

  it("rejects a display name above the maximum length", () => {
    expect_rejection(
      run({
        auth: {
          "@me": JSON.stringify({ ...valid, display_name: "a".repeat(33) })
        }
      }).next
    );
  });

  it("rejects a display name with invalid characters", () => {
    expect_rejection(
      run({
        auth: { "@me": JSON.stringify({ ...valid, display_name: "Alex!" }) }
      }).next
    );
  });

  it("trims the display name", () => {
    const { socket, next } = run({
      auth: { "@me": JSON.stringify({ ...valid, display_name: "  Alex  " }) }
    });

    expect(next.mock.calls[0]?.length).toBe(0);
    expect(socket.data.user?.display_name).toBe("Alex");
  });

  it("rejects an id above the maximum length", () => {
    expect_rejection(
      run({
        auth: { "@me": JSON.stringify({ ...valid, id: "a".repeat(65) }) }
      }).next
    );
  });

  it("rejects an id with invalid characters", () => {
    expect_rejection(
      run({ auth: { "@me": JSON.stringify({ ...valid, id: "abc!def" }) } }).next
    );
  });

  it("rejects a null payload", () => {
    expect_rejection(run({ auth: { "@me": "null" } }).next);
  });
});
