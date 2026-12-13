import { ValidationError } from "@kamalyb/errors";
import type { AnyObject } from "types";
import {
  type BaseIssue,
  custom,
  type GenericSchema,
  getDotPath,
  literal,
  nonEmpty,
  optional,
  pipe,
  safeParse,
  strictObject,
  string,
  trim
} from "valibot";

export function RequiredText(message = "This field is required.") {
  return pipe(string(), trim(), nonEmpty(message));
}

export function AnyObjectSchema<T extends object = AnyObject>(
  message = "Expected an object."
) {
  return custom<T>(is_object, message);
}

export const UserSchema = strictObject({
  id: RequiredText("User id is required."),
  display_name: RequiredText("Display name is required.")
});

export const RequestEnvelopeSchema = strictObject({
  __request__: literal(true, "Invalid request envelope."),
  payload: AnyObjectSchema("Request payload must be an object."),
  request_id: optional(RequiredText("Request id cannot be empty."))
});

export function parse<T>(schema: GenericSchema<unknown, T>, value: unknown): T {
  const result = safeParse(schema, value, { abortPipeEarly: true });

  if (!result.success) throw validation_error(result.issues);

  return result.output;
}

export function validation_error(issues: readonly BaseIssue<unknown>[]) {
  return new ValidationError(
    issues.map((issue) => ({
      message: issue.message,
      path: getDotPath(issue) ?? ""
    }))
  );
}

export function is_object(input: unknown): input is AnyObject {
  return !(
    typeof input !== "object" ||
    Array.isArray(input) ||
    input instanceof Date ||
    input === null ||
    input instanceof Map
  );
}
