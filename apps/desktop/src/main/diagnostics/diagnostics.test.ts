import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createLogger, type LogRecord } from "@grafita/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installCrashHandlers } from "./crash-handlers.ts";
import { MAX_REPORTS, writeErrorReport } from "./error-report.ts";
import { fileSink, LOG_FILE, LOG_GENERATIONS } from "./file-sink.ts";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "grafita-logs-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

const context = { appVersion: "0.0.0", platform: "win32", where: "test" };

describe("file sink", () => {
  it("appends JSON lines and rotates by size, keeping a bounded number of files", () => {
    const logger = createLogger(fileSink(dir, 200));
    for (let i = 0; i < 40; i += 1) logger.info("tick", { i });
    const files = readdirSync(dir).sort();
    expect(files).toEqual([LOG_FILE, `${LOG_FILE}.1`, `${LOG_FILE}.2`].slice(0, LOG_GENERATIONS));
    const last = readFileSync(join(dir, LOG_FILE), "utf8").trim().split("\n").at(-1) ?? "";
    expect((JSON.parse(last) as LogRecord).fields).toEqual({ i: 39 });
  });

  it("never throws when the folder cannot be written", () => {
    const blocker = join(dir, "file");
    writeFileSync(blocker, "");
    expect(() => {
      fileSink(join(blocker, "logs"))({ time: "", level: "info", event: "x", fields: {} });
    }).not.toThrow();
  });
});

describe("error report", () => {
  it("writes a redacted local report", () => {
    const name = writeErrorReport(
      dir,
      new Error("cannot open C:\\Users\\joao\\a.grafita"),
      context,
    );
    const text = readFileSync(join(dir, name ?? ""), "utf8");
    expect(text).toContain("cannot open <path>");
    expect(text).not.toContain("joao");
  });

  it("keeps only the most recent reports", () => {
    for (let i = 0; i < MAX_REPORTS + 5; i += 1) {
      writeErrorReport(dir, new Error("x"), context, new Date(Date.UTC(2026, 0, 1, 0, 0, i)));
    }
    const reports = readdirSync(dir);
    expect(reports).toHaveLength(MAX_REPORTS);
    expect(reports.sort()[0]).toContain("00-00-05");
  });

  it("returns undefined instead of throwing when it cannot write", () => {
    const blocker = join(dir, "file");
    writeFileSync(blocker, "");
    expect(writeErrorReport(join(blocker, "x"), new Error("x"), context)).toBeUndefined();
    expect(existsSync(join(blocker, "x"))).toBe(false);
  });
});

describe("crash handlers", () => {
  it("logs and reports main-process failures and dead renderers", () => {
    const listeners = new Map<string, (...args: unknown[]) => void>();
    const on = (event: string, listener: (...args: unknown[]) => void): void => {
      listeners.set(event, listener);
    };
    const records: LogRecord[] = [];
    const report = vi.fn();
    installCrashHandlers(
      createLogger((r) => records.push(r)),
      report,
      { on },
      { on },
    );

    listeners.get("uncaughtException")?.(new Error("boom /home/u/x/y"));
    listeners.get("render-process-gone")?.({}, {}, { reason: "crashed", exitCode: 5 });
    listeners.get("child-process-gone")?.({}, { reason: "oom", exitCode: 9 });

    expect(report).toHaveBeenCalledWith(expect.any(Error), "uncaughtException");
    expect(records.map((r) => [r.event, r.fields["reason"] ?? r.fields["errorMessage"]])).toEqual([
      ["uncaughtException", "boom <path>"],
      ["render-process-gone", "crashed"],
      ["child-process-gone", "oom"],
    ]);
  });
});
