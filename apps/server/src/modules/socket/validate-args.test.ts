import { ValidationError } from "@kamalyb/errors";
import { maxLength, pipe, strictObject } from "valibot";
import { describe, expect, it } from "vitest";
import { AnyObjectSchema, parse, RequiredText } from "../../utils/schema.js";
import { validate_args } from "./validate-args.js";

const cb = () => {
  void 0;
};

const payload = { hello: "world" };

const OVERLOAD_ERROR = /Parameters must satisfy/;

const envelope = (body: object, request_id?: string) => ({
  __request__: true,
  payload: body,
  ...(request_id ? { request_id } : {})
});

function get_validation_error(fn: () => unknown): ValidationError {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(ValidationError);
    return error as ValidationError;
  }

  throw new Error("Expected a ValidationError.");
}

describe("validate_args", () => {
  it("returns empty when called with no arguments", () => {
    expect(validate_args()).toEqual({
      event_payload: undefined,
      cb: undefined,
      __request__: false
    });
  });

  it("treats a lone function as the callback", () => {
    const result = validate_args(cb);

    expect(result.event_payload).toBeUndefined();
    expect(result.cb).toBe(cb);
    expect(result.__request__).toBe(false);
  });

  it("accepts a payload", () => {
    const result = validate_args(payload);

    expect(result.event_payload).toBe(payload);
    expect(result.cb).toBeUndefined();
    expect(result.__request__).toBe(false);
  });

  it("accepts a payload and a callback", () => {
    const result = validate_args(payload, cb);

    expect(result.event_payload).toBe(payload);
    expect(result.cb).toBe(cb);
    expect(result.__request__).toBe(false);
  });

  it("accepts an undefined payload and a callback", () => {
    const result = validate_args(undefined, cb);

    expect(result.event_payload).toBeUndefined();
    expect(result.cb).toBe(cb);
    expect(result.__request__).toBe(false);
  });

  it("rejects more than two arguments", () => {
    expect(() => validate_args(payload, cb, "extra")).toThrow(OVERLOAD_ERROR);
  });

  it("rejects non-object payloads", () => {
    for (const value of [null, "text", 1, false, []])
      expect(() => validate_args(value)).toThrow(ValidationError);
  });

  it("rejects a non-function callback", () => {
    for (const value of [null, 1, "cb", {}])
      expect(() => validate_args(payload, value)).toThrow(ValidationError);
  });

  describe("request envelope", () => {
    it("unwraps the payload, flag and request id", () => {
      const result = validate_args(envelope(payload, "req-1"), cb);

      expect(result.event_payload).toBe(payload);
      expect(result.cb).toBe(cb);
      expect(result.__request__).toBe(true);
      expect(result.request_id).toBe("req-1");
    });

    it("unwraps the payload without a request id", () => {
      const result = validate_args(envelope(payload));

      expect(result.event_payload).toBe(payload);
      expect(result.__request__).toBe(true);
      expect(result.request_id).toBeUndefined();
    });

    it("treats a payload key without __request__ as a plain payload", () => {
      const raw = { payload: { hello: "world" } };
      const result = validate_args(raw);

      expect(result.event_payload).toBe(raw);
      expect(result.__request__).toBe(false);
    });

    it("rejects __request__: false", () => {
      expect(() => validate_args({ __request__: false, payload })).toThrow(
        ValidationError
      );
    });

    it("rejects a missing payload", () => {
      const error = get_validation_error(() =>
        validate_args({ __request__: true })
      );

      expect(error.serialize().map((prop) => prop.path)).toEqual(["payload"]);
    });

    it("rejects a non-object payload", () => {
      for (const value of [null, "text", 1, false, []])
        expect(() =>
          validate_args({ __request__: true, payload: value })
        ).toThrow(ValidationError);
    });

    it("rejects unknown envelope keys", () => {
      expect(() =>
        validate_args({ __request__: true, payload, extra: 1 })
      ).toThrow(ValidationError);
    });

    it("rejects an empty request id", () => {
      for (const request_id of ["", "   "])
        expect(() =>
          validate_args({ __request__: true, payload, request_id })
        ).toThrow(ValidationError);
    });
  });
});

describe("schema helpers", () => {
  it("RequiredText trims values and rejects whitespace-only strings", () => {
    const schema = strictObject({
      value: RequiredText("Value is required.")
    });

    expect(parse(schema, { value: "  hello  " })).toEqual({
      value: "hello"
    });

    const error = get_validation_error(() => parse(schema, { value: "   " }));

    expect(error.serialize()).toEqual([
      { message: "Value is required.", path: "value" }
    ]);
  });

  it("reports one issue per field when a pipe fails early", () => {
    const schema = strictObject({
      name: pipe(
        RequiredText("Name is required."),
        maxLength(3, "Name must be at most 3 characters.")
      )
    });

    const error = get_validation_error(() => parse(schema, { name: "" }));

    expect(error.serialize()).toHaveLength(1);
    expect(error.serialize()[0]?.path).toBe("name");
  });

  it("rejects arrays and other non-plain objects for AnyObjectSchema", () => {
    const schema = strictObject({
      value: AnyObjectSchema("Value must be an object.")
    });

    expect(parse(schema, { value: { hello: "world" } })).toEqual({
      value: { hello: "world" }
    });

    for (const value of [[], null, new Date(), new Map()])
      expect(() => parse(schema, { value })).toThrow(ValidationError);
  });
});
