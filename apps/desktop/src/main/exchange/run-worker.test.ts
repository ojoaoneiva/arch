import { EventEmitter } from "node:events";
import type { Worker, WorkerOptions } from "node:worker_threads";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WORKER_TIMEOUT_MS, runWorker } from "./run-worker.ts";

class FakeWorker extends EventEmitter {
  readonly terminate = vi.fn(() => Promise.resolve(0));
  constructor(private readonly onMessage: (worker: FakeWorker) => void) {
    super();
  }
  postMessage(): void {
    this.onMessage(this);
  }
}

const spawnWith = (onMessage: (worker: FakeWorker) => void) => {
  const worker = new FakeWorker(onMessage);
  const spawn = vi.fn<(options: WorkerOptions) => Worker>(() => worker as unknown as Worker);
  return { worker, spawn };
};

afterEach(() => {
  vi.useRealTimers();
});

describe("runWorker", () => {
  it("resolves the worker's answer under resource limits and terminates it", async () => {
    const { worker, spawn } = spawnWith((w) => w.emit("message", { bodies: [] }));
    await expect(runWorker(spawn, new Uint8Array())).resolves.toEqual({ bodies: [] });
    expect(spawn.mock.calls[0]?.[0].resourceLimits?.maxOldGenerationSizeMb).toBeGreaterThan(0);
    expect(worker.terminate).toHaveBeenCalled();
  });

  it("resolves undefined when the worker fails or exits", async () => {
    const failing = spawnWith((w) => w.emit("error", new Error("out of memory")));
    await expect(runWorker(failing.spawn, new Uint8Array())).resolves.toBeUndefined();
    const exiting = spawnWith((w) => w.emit("exit", 1));
    await expect(runWorker(exiting.spawn, new Uint8Array())).resolves.toBeUndefined();
  });

  it("gives up after the time limit", async () => {
    vi.useFakeTimers();
    const { worker, spawn } = spawnWith(() => undefined);
    const reply = runWorker(spawn, new Uint8Array());
    vi.advanceTimersByTime(WORKER_TIMEOUT_MS);
    await expect(reply).resolves.toBeUndefined();
    expect(worker.terminate).toHaveBeenCalled();
  });
});
