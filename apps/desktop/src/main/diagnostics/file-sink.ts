/**
 * Local log file (JSON lines) with size-based rotation. Nothing is ever sent anywhere (SEC-01).
 * Logging must never take the app down, so write failures are swallowed.
 */
import { appendFileSync, existsSync, mkdirSync, renameSync, statSync } from "node:fs";
import { join } from "node:path";
import type { LogSink } from "@grafita/core";

export const LOG_FILE = "grafita.log";
export const MAX_LOG_BYTES = 1_000_000;
export const LOG_GENERATIONS = 3;

const rotate = (file: string): void => {
  for (let i = LOG_GENERATIONS - 1; i >= 1; i -= 1) {
    const from = i === 1 ? file : `${file}.${String(i - 1)}`;
    if (existsSync(from)) renameSync(from, `${file}.${String(i)}`);
  }
};

export const fileSink = (dir: string, maxBytes = MAX_LOG_BYTES): LogSink => {
  const file = join(dir, LOG_FILE);
  return (record) => {
    try {
      mkdirSync(dir, { recursive: true });
      if (existsSync(file) && statSync(file).size >= maxBytes) rotate(file);
      appendFileSync(file, `${JSON.stringify(record)}\n`);
    } catch {
      // Intentionally ignored: a full disk or locked file must not crash the app.
    }
  };
};
