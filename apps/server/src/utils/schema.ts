import { ValidationError } from "@kamalyb/errors";
import type { AnyObject } from "types";
import {
  type BaseIssue,
  custom,
  type GenericSchema,
  getDotPath,
  literal,
  maxLength,
  minLength,
  nonEmpty,
  optional,
  pipe,
  regex,
  safeParse,
  strictObject,
  string,
  trim
} from "valibot";
import {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH,
  USER_ID_MAX_LENGTH
} from "./constants.js";

const DISPLAY_NAME_PATTERN = /^[A-Za-z0-9 ]+$/;
const USER_ID_PATTERN = /^[A-Za-z0-9_-]+$/;

export function RequiredText(message = "This field is required.") {
  return pipe(string(), trim(), nonEmpty(message));
}

export function DisplayName(message = "Display name is required.") {
  return pipe(
    string(),
    trim(),
    nonEmpty(message),
    minLength(
      DISPLAY_NAME_MIN_LENGTH,
      `Display name must be at least ${DISPLAY_NAME_MIN_LENGTH} characters.`
    ),
    maxLength(
      DISPLAY_NAME_MAX_LENGTH,
      `Display name must be at most ${DISPLAY_NAME_MAX_LENGTH} characters.`
    ),
    regex(
      DISPLAY_NAME_PATTERN,
      "Display name may only contain letters, numbers and spaces."
    )
  );
}

export function AnyObjectSchema<T extends object = AnyObject>(
  message = "Expected an object."
) {
  return custom<T>(is_object, message);
}

export const UserSchema = strictObject({
  id: pipe(
    RequiredText("User id is required."),
    maxLength(
      USER_ID_MAX_LENGTH,
      `User id must be at most ${USER_ID_MAX_LENGTH} characters.`
    ),
    regex(USER_ID_PATTERN, "User id contains invalid characters.")
  ),
  display_name: DisplayName()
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
