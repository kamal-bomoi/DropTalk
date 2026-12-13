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
