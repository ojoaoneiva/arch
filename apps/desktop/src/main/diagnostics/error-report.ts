/**
 * Local error report (M0-B9): one redacted JSON file per crash, kept on this computer only.
 * The user may attach it to a support request by hand; the app never sends it.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { errorFields, redact, type LogFields } from "@grafita/core";

export const MAX_REPORTS = 20;
const PREFIX = "error-";

export interface ReportContext {
  readonly appVersion: string;
  readonly platform: string;
  readonly where: string;
}

const prune = (dir: string): void => {
  const reports = readdirSync(dir)
    .filter((name) => name.startsWith(PREFIX))
    .sort();
  for (const name of reports.slice(0, Math.max(0, reports.length - MAX_REPORTS))) {
    rmSync(join(dir, name), { force: true });
  }
};

export const writeErrorReport = (
  dir: string,
  error: unknown,
  context: ReportContext,
  now: Date = new Date(),
): string | undefined => {
  try {
    mkdirSync(dir, { recursive: true });
    const name = `${PREFIX}${now.toISOString().replace(/[:.]/g, "-")}.json`;
    const fields: LogFields = { ...errorFields(error), where: context.where };
    const report = {
      time: now.toISOString(),
      appVersion: context.appVersion,
      platform: context.platform,
      ...Object.fromEntries(
        Object.entries(fields).map(([k, v]) => [k, typeof v === "string" ? redact(v) : v]),
      ),
    };
    writeFileSync(join(dir, name), JSON.stringify(report, null, 2));
    prune(dir);
    return name;
  } catch {
    return undefined;
  }
};
