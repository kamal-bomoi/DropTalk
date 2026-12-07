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

const overloaderror = new Error(
  `Parameters must satisfy the following overload: ${overload}`
);

export const validateargs = (
  ...args: Anything[]
): {
  eventpayload: EventPayload<ServerEvent> | undefined;
  cb: Fn | undefined;
  __request__?: boolean | undefined;
  request_id?: string;
} => {
  if (!args.length) return { eventpayload: undefined, cb: undefined };

  if (args.length > 2) throw overloaderror;

  const [data, cb] = args;

  let callbackfn: (() => void) | undefined;
  let eventpayload: EventPayload<ServerEvent> | undefined;

  let __request__ = false;
  let request_id: string | undefined;

  const set = (p: { [key: string]: unknown }) => {
    if (!isobject(p))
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
    if (!isobject(data))
      throw new ValidationError("Expected data to be an object.");

    if (!isfunction(cb))
      throw new ValidationError("Expected callback to be a function.");

    eventpayload = set(data);
    callbackfn = cb;
  } else if (data && !cb && typeof data !== "function") {
    if (!isobject(data))
      throw new ValidationError("Expected data to be an object.");

    eventpayload = set(data);
    callbackfn = undefined;
  } else if (data && !cb && typeof data === "function") {
    eventpayload = undefined;
    callbackfn = data;
  } else if (!data && !cb) {
    eventpayload = undefined;
    callbackfn = undefined;
  } else if (!data && cb) {
    if (!isfunction(cb))
      throw new ValidationError("Expected callback to be a function.");

    eventpayload = undefined;
    callbackfn = cb;
  } else throw overloaderror;

  return { eventpayload, cb: callbackfn, __request__, request_id };
};

const UserSchema = s.object<Pick<User, "_id" | "display_name">>({
  _id: s.string(),
  display_name: s.string()
});

export const authenticate: Parameters<TypedIO["use"]>[0] = (socket, next) => {
  const raw = socket.handshake.query["@me"];

  if (!raw || typeof raw !== "string") return next(new NotAuthorizedError());

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    void e;
  }

  if (!parsed) return next(new NotAuthorizedError());

  const { error } = UserSchema.validate(parsed);

  if (error) return next(new NotAuthorizedError());

  next();
};

export const onerror = ({
  error,
  socket,
  event,
  peer,
  __request__,
  request_id
}: {
  error: Error;
  socket: TypedSocket;
  event: E;
  peer: Peer;
  __request__?: boolean;
  request_id?: string;
}) => {
  const on = __request__ ? "request error" : "error";

  if (error instanceof CustomError)
    return socket.emit(
      on,
      new SocketEventError(event.on, error.serialize(), request_id)
    );

  if (joi.isError(error))
    return socket.emit(
      on,
      new SocketEventError(
        event.on,
        new JoiValidationError(error.details).serialize(),
        request_id
      )
    );

  logger.error(error, {
    extra: {
      event: event.on,
      user: peer.user,
      __request__
    }
  });

  return socket.emit(
    on,
    new SocketEventError(
      event.on,
      {
        message: error.message
      },
      request_id
    )
  );
};

function isobject(x: unknown) {
  return !(
    typeof x !== "object" ||
    Array.isArray(x) ||
    x instanceof Date ||
    x === null ||
    x instanceof Map
  );
}

function isfunction(x: unknown) {
  return typeof x === "function";
}
