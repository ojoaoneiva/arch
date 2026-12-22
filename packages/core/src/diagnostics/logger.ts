/**
 * Logger port (doc 09 section 3) with redaction built in: every string that passes through it,
 * message, field or error, is redacted before it reaches the sink. Fields are flat primitives,
 * so no object (and no model data) can be logged by accident.
 */
import { redact } from "./redact.ts";

export type LogLevel = "debug" | "info" | "warn" | "error";
export type LogValue = string | number | boolean | null;
export type LogFields = Readonly<Record<string, LogValue>>;

export interface LogRecord {
  readonly time: string;
  readonly level: LogLevel;
  readonly event: string;
  readonly fields: LogFields;
}

export type LogSink = (record: LogRecord) => void;

export interface Logger {
  readonly debug: (event: string, fields?: LogFields) => void;
  readonly info: (event: string, fields?: LogFields) => void;
  readonly warn: (event: string, fields?: LogFields) => void;
  readonly error: (event: string, fields?: LogFields) => void;
}

const ORDER: Readonly<Record<LogLevel, number>> = { debug: 0, info: 1, warn: 2, error: 3 };

const redactFields = (fields: LogFields): LogFields =>
  Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [
      redact(key),
      typeof value === "string" ? redact(value) : value,
    ]),
  );

/** Flattens an unknown thrown value into redacted, primitive fields. */
export const errorFields = (error: unknown): LogFields => {
  if (!(error instanceof Error)) return { errorType: typeof error };
  return {
    errorName: error.name,
    errorMessage: error.message,
    errorStack: error.stack ?? null,
  };
};

export const createLogger = (
  sink: LogSink,
  minLevel: LogLevel = "info",
  now: () => Date = () => new Date(),
): Logger => {
  const write =
    (level: LogLevel) =>
    (event: string, fields: LogFields = {}): void => {
      if (ORDER[level] < ORDER[minLevel]) return;
      sink({
        time: now().toISOString(),
        level,
        event: redact(event),
        fields: redactFields(fields),
      });
    };
  return { debug: write("debug"), info: write("info"), warn: write("warn"), error: write("error") };
};
