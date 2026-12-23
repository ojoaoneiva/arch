/** Runs an exchange worker (DXF, SketchUp) once, with memory and time limits (SEC-21, SEC-23). */
import type { Worker, WorkerOptions } from "node:worker_threads";

export const WORKER_TIMEOUT_MS = 60_000;

const LIMITS: WorkerOptions = {
  resourceLimits: { maxOldGenerationSizeMb: 1536, maxYoungGenerationSizeMb: 64, stackSizeMb: 8 },
};

/** Resolves the worker's answer, or undefined on error, exit or timeout; always terminates it. */
export const runWorker = (
  spawn: (options: WorkerOptions) => Worker,
  message: unknown,
): Promise<unknown> =>
  new Promise((resolve) => {
    const worker = spawn(LIMITS);
    const finish = (value: unknown): void => {
      clearTimeout(timer);
      resolve(value);
      void worker.terminate();
    };
    const timer = setTimeout(() => {
      finish(undefined);
    }, WORKER_TIMEOUT_MS);
    worker.once("message", finish);
    worker.once("error", () => {
      finish(undefined);
    });
    worker.once("exit", () => {
      finish(undefined);
    });
    worker.postMessage(message);
  });
