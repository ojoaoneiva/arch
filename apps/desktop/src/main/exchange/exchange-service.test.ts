import { describe, expect, it, vi } from "vitest";
import { readDxf } from "@grafita/interop/dxf-read";
import { writeDxf } from "@grafita/interop";
import { readGlb } from "@grafita/interop/glb-read";
import { createExchangeService, IMAGE_MAX_BYTES, type ExchangeIo } from "./exchange-service.ts";

const dxfBytes = new TextEncoder().encode(
  writeDxf([{ shape: { kind: "line", a: { x: 0, y: 0 }, b: { x: 100, y: 0 } } }]),
);
/** PNG signature and an IHDR chunk header for a 2 × 1 picture. */
const png = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 2,
  0, 0, 0, 1,
]);
const bomb = Uint8Array.from([...png.slice(0, 16), 0, 1, 0, 0, 0, 1, 0, 0]);

const setup = (file: Uint8Array, picked: string | null = "C:/in/file") => {
  const write = vi.fn(() => Promise.resolve());
  const io: ExchangeIo = {
    sizeOf: () => Promise.resolve(file.byteLength),
    read: () => Promise.resolve(file),
    write,
    parseDxf: (bytes) => {
      const read = readDxf(new TextDecoder().decode(bytes));
      return Promise.resolve(read.ok ? read.value : undefined);
    },
    runSkp: () => Promise.resolve(undefined),
    readGlb: (bytes) => {
      const read = readGlb(bytes);
      return Promise.resolve(
        read.ok ? { ok: true, value: read.value } : { ok: false, error: read.error },
      );
    },
  };
  const dialogs = {
    chooseImport: () => Promise.resolve(picked ?? undefined),
    chooseExport: () => Promise.resolve(picked ?? undefined),
  };
  return { service: createExchangeService(dialogs, io), write };
};

describe("exchange service", () => {
  it("imports a DXF through the parser and validates the reply", async () => {
    const reply = await setup(dxfBytes).service.importDxf();
    expect(reply.ok && reply.value.bodies.map((body) => body.kind)).toEqual(["detail-line"]);
  });

  it("refuses unreadable DXF and cancelled dialogs", async () => {
    const corrupt = await setup(new TextEncoder().encode("not a dxf")).service.importDxf();
    expect(corrupt).toEqual({ ok: false, error: { code: "corrupt-file" } });
    const cancelled = await setup(dxfBytes, null).service.importDxf();
    expect(cancelled).toEqual({ ok: false, error: { code: "cancelled" } });
  });

  it("accepts only PNG or JPEG images under the size limit", async () => {
    const image = await setup(png).service.importImage();
    expect(image.ok && image.value.mime).toBe("image/png");
    expect(await setup(bomb).service.importImage()).toEqual({
      ok: false,
      error: { code: "file-too-large" },
    });
    const other = await setup(Uint8Array.from([1, 2, 3])).service.importImage();
    expect(other).toEqual({ ok: false, error: { code: "corrupt-file" } });
    const big = setup(png);
    const huge = createExchangeService(
      { chooseImport: () => Promise.resolve("x"), chooseExport: () => Promise.resolve("x") },
      {
        sizeOf: () => Promise.resolve(IMAGE_MAX_BYTES + 1),
        read: () => Promise.reject(new Error("must not read")),
        write: big.write,
        parseDxf: () => Promise.resolve(undefined),
        runSkp: () => Promise.resolve(undefined),
        readGlb: () => Promise.resolve(undefined),
      },
    );
    expect(await huge.importImage()).toEqual({ ok: false, error: { code: "file-too-large" } });
  });

  it("imports a glTF binary through its reader, refusing what is broken or too large", async () => {
    const json = new TextEncoder().encode(
      JSON.stringify({
        asset: { version: "2.0" },
        nodes: [{ mesh: 0 }],
        meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
        accessors: [
          { componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 1] },
        ],
      }).padEnd(156, " "),
    );
    const glb = new Uint8Array(20 + json.length);
    const view = new DataView(glb.buffer);
    [0x46546c67, 2, glb.length, json.length, 0x4e4f534a].forEach((v, i) => {
      view.setUint32(i * 4, v, true);
    });
    glb.set(json, 20);
    const model = await setup(glb).service.importModel();
    expect(model.ok && model.value.height).toBeCloseTo(1000);
    const broken = await setup(Uint8Array.from([1, 2, 3])).service.importModel();
    expect(broken).toEqual({ ok: false, error: { code: "corrupt-file" } });
    const huge = await setup(new Uint8Array(40 * 1024 * 1024)).service.importModel();
    expect(huge).toEqual({ ok: false, error: { code: "file-too-large" } });
  });

  it("exports to the chosen path with the format's extension", async () => {
    const { service, write } = setup(png, "C:/out/plan");
    expect(await service.exportFile("dxf", "0\nEOF\n")).toEqual({ ok: true, value: null });
    expect(write).toHaveBeenCalledWith("C:/out/plan.dxf", "0\nEOF\n");
    await service.exportFile("xlsx", new Uint8Array(2));
    expect(write).toHaveBeenCalledWith("C:/out/plan.xlsx", new Uint8Array(2));
  });
});
