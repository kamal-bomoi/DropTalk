import { CustomError, NotAuthorizedError } from "@kamalyb/errors";
import type { Fn } from "types";
import { safeParse } from "valibot";
import { logger } from "./../../lib/logger.js";
import { UserSchema } from "../../utils/schema.js";
import { SocketEventError } from "./socket-event-error.js";
import type { E, TypedIO, TypedSocket } from "./types.js";

export const authenticate: Parameters<TypedIO["use"]>[0] = (socket, next) => {
  const raw = socket.handshake.query["@me"];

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

export const on_error = ({
  error,
  socket,
  event,
  cb,
  __request__,
  request_id
}: {
  error: Error;
  socket: TypedSocket;
  event: E;
  cb?: Fn;
  __request__?: boolean;
  request_id?: string;
}) => {
  const on = __request__ ? "request error" : "error";

  if (!(error instanceof CustomError))
    logger.error({ error, event: event.on, __request__ });

  const payload = socket_error(event, error, request_id);

  socket.emit(on, payload);

  cb?.(payload);
};

function socket_error(event: E, error: Error, request_id?: string) {
  if (error instanceof CustomError)
    return new SocketEventError(event.on, error.serialize(), request_id);

  return new SocketEventError(event.on, { message: error.message }, request_id);
}
