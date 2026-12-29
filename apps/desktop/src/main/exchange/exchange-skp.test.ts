import type { MeshExport } from "@grafita/core";
import { readSkp, writeSkp } from "@grafita/interop/skp-io";
import { describe, expect, it, vi } from "vitest";
import { createExchangeService, type ExchangeIo, type SkpJob } from "./exchange-service.ts";

/** What the worker does with a job, run inline. */
const inline = (job: SkpJob): unknown =>
  job.op === "read" ? readSkp(job.bytes) : { ok: true, value: writeSkp(job.model) };

const triangle: MeshExport = {
  groups: [
    {
      name: "Walls",
      color: [200, 200, 200],
      positions: [0, 0, 0, 1000, 0, 0, 0, 1000, 500],
      indices: [0, 1, 2],
    },
  ],
};

const setup = (options: {
  file?: Uint8Array;
  size?: number;
  picked?: string | undefined;
  runSkp?: ExchangeIo["runSkp"];
}) => {
  const write = vi.fn(() => Promise.resolve());
  const io: ExchangeIo = {
    sizeOf: () => Promise.resolve(options.size ?? options.file?.byteLength ?? 0),
    read: () => Promise.resolve(options.file ?? new Uint8Array()),
    write,
    parseDxf: () => Promise.resolve(undefined),
    readGlb: () => Promise.resolve(undefined),
    runSkp: options.runSkp ?? ((job) => Promise.resolve(inline(job))),
  };
  const picked = "picked" in options ? options.picked : "C:/out/model";
  const dialogs = {
    chooseImport: () => Promise.resolve(picked),
    chooseExport: () => Promise.resolve(picked),
  };
  return { service: createExchangeService(dialogs, io), write };
};

describe("SketchUp exchange (M4.11)", () => {
  it("exports through the worker and imports the file back, validated", async () => {
    const out = setup({});
    expect(await out.service.exportSkp(triangle)).toEqual({ ok: true, value: null });
    expect(out.write).toHaveBeenCalledWith("C:/out/model.skp", expect.any(Uint8Array));
    const file = writeSkp(triangle);
    const reply = await setup({ file }).service.importSkp();
    expect(reply.ok && reply.value.height).toBeCloseTo(500, 0);
  });

  it("refuses large, corrupt or broken replies and cancelled dialogs", async () => {
    const huge = setup({ file: new Uint8Array(4), size: 65 * 1024 * 1024 });
    expect(await huge.service.importSkp()).toEqual({
      ok: false,
      error: { code: "file-too-large" },
    });
    const corrupt = setup({ file: new Uint8Array([1, 2, 3]) });
    expect(await corrupt.service.importSkp()).toEqual({
      ok: false,
      error: { code: "corrupt-file" },
    });
    const big = setup({
      file: new Uint8Array(4),
      runSkp: () => Promise.resolve({ ok: false, error: "too-large" }),
    });
    expect(await big.service.importSkp()).toEqual({ ok: false, error: { code: "file-too-large" } });
    const forged = setup({
      file: new Uint8Array(4),
      runSkp: () => Promise.resolve({ ok: true, value: { groups: "x" } }),
    });
    expect(await forged.service.importSkp()).toEqual({
      ok: false,
      error: { code: "corrupt-file" },
    });
    const dead = setup({ runSkp: () => Promise.resolve(undefined) });
    expect(await dead.service.exportSkp(triangle)).toEqual({
      ok: false,
      error: { code: "unexpected" },
    });
    const cancelled = setup({ picked: undefined });
    expect(await cancelled.service.exportSkp(triangle)).toEqual({
      ok: false,
      error: { code: "cancelled" },
    });
    expect(await cancelled.service.importSkp()).toEqual({
      ok: false,
      error: { code: "cancelled" },
    });
  });
});
