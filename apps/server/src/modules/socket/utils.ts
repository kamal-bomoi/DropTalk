import {
  CustomError,
  NotAuthorizedError,
  ValidationError
} from "@kamalyb/errors";
import joi from "joi";
import type { AnyObject, Anything, Fn, User } from "types";
import { logger } from "./../../lib/logger.js";
import { JoiValidationError } from "../../utils/error.js";
import { s } from "../../utils/schema.js";
import type { Peer } from "../mediasoup/peer.js";
import { SocketEventError } from "./socket-event-error.js";
import type {
  E,
  EventPayload,
  ServerEvent,
  TypedIO,
  TypedSocket
} from "./types.js";

const overload = `
  (data: object, cb: Function); 
  (data: object); 
  (data: undefined | {}, cb: Function);
  (cb: Function); 
  ();
`;

const overload_error = new Error(
  `Parameters must satisfy the following overload: ${overload}`
);

export const validate_args = (
  ...args: Anything[]
): {
  event_payload: EventPayload<ServerEvent> | undefined;
  cb: Fn | undefined;
  __request__?: boolean | undefined;
  request_id?: string;
} => {
  if (!args.length) return { event_payload: undefined, cb: undefined };

  if (args.length > 2) throw overload_error;

  const [data, cb] = args;

  let callback_fn: (() => void) | undefined;
  let event_payload: EventPayload<ServerEvent> | undefined;

  let __request__ = false;
  let request_id: string | undefined;

  const set = (p: { [key: string]: unknown }) => {
    if (!is_object(p))
      throw new ValidationError("Expected data to be an object.");

    if (typeof p.__request__ === "undefined")
      return p as EventPayload<ServerEvent>;

    if (!Object.hasOwn(p, "payload"))
      throw new ValidationError(
        `Expected payload to be contained in 'payload' property if __request__ (i.e, The request is coming from 'request' function) is present [and must be true].`
      );

    const { error, value } = s.validate(
      s.object<{
        payload: AnyObject;
        __request__: true;
        request_id?: string;
      }>({
        __request__: s.boolean().valid(true),
        payload: s.anyobject(),
        request_id: s.string().optional()
      }),
      p
    );

    if (error)
      throw new ValidationError(
        error.details.map((error) => ({
          message: error.message,
          path: error.path.join(".")
        }))
      );

    __request__ = value.__request__;
    request_id = value.request_id;

    return value.payload as EventPayload<ServerEvent>;
  };

  if (data && cb) {
    if (!is_object(data))
      throw new ValidationError("Expected data to be an object.");

    if (!is_function(cb))
      throw new ValidationError("Expected callback to be a function.");

    event_payload = set(data);
    callback_fn = cb;
  } else if (data && !cb && typeof data !== "function") {
    if (!is_object(data))
      throw new ValidationError("Expected data to be an object.");

    event_payload = set(data);
    callback_fn = undefined;
  } else if (data && !cb && typeof data === "function") {
    event_payload = undefined;
    callback_fn = data;
  } else if (!data && !cb) {
    event_payload = undefined;
    callback_fn = undefined;
  } else if (!data && cb) {
    if (!is_function(cb))
      throw new ValidationError("Expected callback to be a function.");

    event_payload = undefined;
    callback_fn = cb;
  } else throw overload_error;

  return { event_payload, cb: callback_fn, __request__, request_id };
};

const UserSchema = s.object<Pick<User, "id" | "display_name">>({
  id: s.string(),
  display_name: s.string()
});

export const authenticate: Parameters<TypedIO["use"]>[0] = (socket, next) => {
  const raw = socket.handshake.query["@me"];

  if (!raw || typeof raw !== "string") return next(new NotAuthorizedError());

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return next(new NotAuthorizedError());
  }

  const { error, value } = UserSchema.validate(parsed);

  if (error) return next(new NotAuthorizedError());

  socket.data.user = value;

  next();
};

export const on_error = ({
  error,
  socket,
  event,
  peer,
  cb,
  __request__,
  request_id
}: {
  error: Error;
  socket: TypedSocket;
  event: E;
  peer: Peer;
  cb?: Fn;
  __request__?: boolean;
  request_id?: string;
}) => {
  const on = __request__ ? "request error" : "error";

  if (!(error instanceof CustomError) && !joi.isError(error))
    logger.error(error, {
      extra: {
        event: event.on,
        user: peer.user,
        __request__
      }
    });

  const payload = socket_error(event, error, request_id);

  socket.emit(on, payload);

  cb?.(payload);
};

function socket_error(event: E, error: Error, request_id?: string) {
  if (error instanceof CustomError)
    return new SocketEventError(event.on, error.serialize(), request_id);

  if (joi.isError(error))
    return new SocketEventError(
      event.on,
      new JoiValidationError(error.details).serialize(),
      request_id
    );

  return new SocketEventError(event.on, { message: error.message }, request_id);
}

function is_object(x: unknown) {
  return !(
    typeof x !== "object" ||
    Array.isArray(x) ||
    x instanceof Date ||
    x === null ||
    x instanceof Map
  );
}

function is_function(x: unknown) {
  return typeof x === "function";
}
