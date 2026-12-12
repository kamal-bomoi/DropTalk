import { CustomError, type ErrorProps } from "@kamalyb/errors";
import type { ValidationErrorItem } from "joi";

export class JoiValidationError extends CustomError {
  readonly status = 422;

  readonly name = "ValidationError";

  constructor(public errors: ValidationErrorItem[]) {
    super(errors.map((error) => error.message).join(", "));
  }

  serialize(): ErrorProps[] {
    return this.errors.map((error) => ({
      message: error.message,
      path: error.path.join(".")
    }));
  }
}

export function to_error(value: unknown): Error {
  if (Error.isError(value)) return value;

  return new Error(
    typeof value === "string"
      ? value
      : `Non-Error thrown: ${safe_string(value)}`,
    { cause: value }
  );
}
function safe_string(value: unknown): string {
  try {
    return typeof value === "object" ? JSON.stringify(value) : String(value);
  } catch {
    return String(value);
  }
}
