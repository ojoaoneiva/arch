/**
 * Worker thread of the SketchUp adapter (M4.11, SEC-21): reads one .skp or writes one, then is
 * terminated. The file and the parser stay off the main thread; console output is silenced so
 * nothing from a file reaches a log (SEC-06). Replies are validated by the caller.
 */
import { parentPort } from "node:worker_threads";
import { readSkp, writeSkp } from "@grafita/interop/skp-io";
import type { SkpJob } from "./exchange-service.ts";

const silent = (): void => undefined;
Object.assign(console, { log: silent, info: silent, warn: silent, error: silent, debug: silent });

const run = (job: SkpJob): unknown => {
  if (job.op === "read") return readSkp(job.bytes);
  try {
    return { ok: true, value: writeSkp(job.model) };
  } catch {
    return { ok: false, error: "corrupt" };
  }
};

parentPort?.once("message", (job: SkpJob) => {
  parentPort?.postMessage(run(job));
});
