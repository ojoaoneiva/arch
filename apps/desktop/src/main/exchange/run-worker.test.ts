import { EventEmitter } from "node:events";
import type { Worker, WorkerOptions } from "node:worker_threads";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DXF_WORKER_TIMEOUT_MS, runDxfWorker } from "./run-dxf-worker.ts";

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

describe("runDxfWorker", () => {
  it("resolves the worker's answer under resource limits and terminates it", async () => {
    const { worker, spawn } = spawnWith((w) => w.emit("message", { bodies: [] }));
    await expect(runDxfWorker(spawn, new Uint8Array())).resolves.toEqual({ bodies: [] });
    expect(spawn.mock.calls[0]?.[0].resourceLimits?.maxOldGenerationSizeMb).toBeGreaterThan(0);
    expect(worker.terminate).toHaveBeenCalled();
  });

  it("resolves undefined when the worker fails or exits", async () => {
    const failing = spawnWith((w) => w.emit("error", new Error("out of memory")));
    await expect(runDxfWorker(failing.spawn, new Uint8Array())).resolves.toBeUndefined();
    const exiting = spawnWith((w) => w.emit("exit", 1));
    await expect(runDxfWorker(exiting.spawn, new Uint8Array())).resolves.toBeUndefined();
  });

  it("gives up after the time limit", async () => {
    vi.useFakeTimers();
    const { worker, spawn } = spawnWith(() => undefined);
    const reply = runDxfWorker(spawn, new Uint8Array());
    vi.advanceTimersByTime(DXF_WORKER_TIMEOUT_MS);
    await expect(reply).resolves.toBeUndefined();
    expect(worker.terminate).toHaveBeenCalled();
  });
});
