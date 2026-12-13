import { ValidationError } from "@kamalyb/errors";
import type { Fn } from "types";
import { safeParse } from "valibot";
import {
  is_object,
  RequestEnvelopeSchema,
  validation_error
} from "../../utils/schema.js";
import type { EventPayload, ServerEvent } from "./types.js";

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

export interface ValidatedArgs {
  event_payload: EventPayload<ServerEvent> | undefined;
  cb: Fn | undefined;
  __request__: boolean;
  request_id?: string;
}

export function validate_args(...args: unknown[]): ValidatedArgs {
  if (args.length > 2) throw overload_error;

  let [payload, cb] = args;

  if (typeof payload === "function" && cb === undefined) {
    cb = payload;
    payload = undefined;
  }

  if (cb !== undefined && typeof cb !== "function")
    throw new ValidationError("Expected callback to be a function.");

  if (payload === undefined)
    return {
      event_payload: undefined,
      cb: cb as Fn | undefined,
      __request__: false
    };

  if (!is_object(payload))
    throw new ValidationError("Expected data to be an object.");

  if (payload.__request__ === undefined)
    return {
      event_payload: payload as EventPayload<ServerEvent>,
      cb: cb as Fn | undefined,
      __request__: false
    };

  const result = safeParse(RequestEnvelopeSchema, payload, {
    abortPipeEarly: true
  });

  if (!result.success) throw validation_error(result.issues);

  return {
    event_payload: result.output.payload as EventPayload<ServerEvent>,
    cb: cb as Fn | undefined,
    __request__: true,
    request_id: result.output.request_id
  };
}
