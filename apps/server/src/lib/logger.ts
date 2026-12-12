import { CustomError } from "@kamalyb/errors";
import joi from "joi";
import pino from "pino";
import { to_error } from "../utils/error.js";
import { env } from "./env.js";
import { Sentry } from "./sentry.js";

export interface LogFields {
  [key: string]: unknown;
}

export interface LogPayload extends LogFields {
  message: string;
}

export interface ErrorPayload extends LogFields {
  error: unknown;
  message?: string;
}

interface LogFn<P extends LogFields> {
  (payload: P): void;
  (module: string, payload: P): void;
}

export interface Logger {
  debug: LogFn<LogPayload>;
  info: LogFn<LogPayload>;
  warn: LogFn<LogPayload>;
  error: LogFn<ErrorPayload>;
  fatal: LogFn<ErrorPayload>;
}

type Level = "debug" | "info" | "warn" | "error" | "fatal";

const output = pino({
  level: env.isProduction ? "info" : "debug",
  base: undefined,
  errorKey: "error",
  ...(env.isProduction && { timestamp: pino.stdTimeFunctions.isoTime }),
  ...(env.isDevelopment && {
    transport: {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:hh:MM:ss TT"
      }
    }
  })
});

export const logger: Logger = {
  debug: make<LogPayload>("debug"),
  info: make<LogPayload>("info"),
  warn: make<LogPayload>("warn"),
  error: make<ErrorPayload>("error"),
  fatal: make<ErrorPayload>("fatal")
};

function make<P extends LogFields>(level: Level): LogFn<P> {
  return (a: string | P, b?: P) => {
    const module = typeof a === "string" ? a : undefined;
    const payload = (typeof a === "string" ? b : a) as P;

    const { message, ...fields } = payload;

    const line: LogFields = {
      ...(module ? { module } : undefined),
      ...fields
    };

    const is_error = level === "error" || level === "fatal";

    if (is_error) {
      const error = to_error(line.error);

      if (error instanceof CustomError || joi.isError(error)) return;

      line.error = error;
    }

    const text = is_error
      ? ((message as string | undefined) ?? (line.error as Error).message)
      : (message as string);

    output[level](line, text);

    if (!env.SENTRY_DSN) return;

    if (level === "warn")
      Sentry.captureMessage(text, { level: "warning", extra: line });

    if (is_error) {
      const { error, ...extra } = line;

      Sentry.withScope((scope) => {
        scope.setLevel(level === "fatal" ? "fatal" : "error");
        scope.setExtras({ ...extra, message: text });

        Sentry.captureException(error);
      });
    }
  };
}
