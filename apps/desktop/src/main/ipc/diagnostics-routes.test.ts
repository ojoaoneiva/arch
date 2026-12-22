import { createLogger, type LogRecord } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { diagnosticsRoutes, MAX_REPORTS_PER_MINUTE } from "./diagnostics-routes.ts";

describe("diagnostics routes", () => {
  it("logs redacted renderer errors and caps the rate per minute", async () => {
    const records: LogRecord[] = [];
    let time = 0;
    const [report] = diagnosticsRoutes(
      createLogger((r) => records.push(r)),
      () => time,
    );
    if (report === undefined) throw new Error("route");
    for (let i = 0; i < MAX_REPORTS_PER_MINUTE + 10; i += 1) {
      await report.handle({ where: "side-panel", message: "boom C:\\Users\\x\\a.grafita" });
    }
    expect(records).toHaveLength(MAX_REPORTS_PER_MINUTE);
    expect(records[0]?.fields).toEqual({ where: "side-panel", message: "boom <path>" });
    time = 61_000;
    await report.handle({ where: "w", message: "again" });
    expect(records).toHaveLength(MAX_REPORTS_PER_MINUTE + 1);
    expect(report.payload.safeParse({ where: "", message: "x" }).success).toBe(false);
  });
});
