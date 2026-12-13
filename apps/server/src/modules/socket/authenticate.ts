import { NotAuthorizedError } from "@kamalyb/errors";
import { safeParse } from "valibot";
import { UserSchema } from "../../utils/schema.js";
import type { TypedIO } from "./types.js";

export const authenticate: Parameters<TypedIO["use"]>[0] = (socket, next) => {
  const raw = socket.handshake.auth["@me"];

  if (!raw || typeof raw !== "string") return next(new NotAuthorizedError());

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return next(new NotAuthorizedError());
  }

  const result = safeParse(UserSchema, parsed, { abortPipeEarly: true });

  if (!result.success) return next(new NotAuthorizedError());

  socket.data.user = result.output;

  next();
};
