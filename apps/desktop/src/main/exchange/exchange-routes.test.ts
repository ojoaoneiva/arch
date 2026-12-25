import { ok } from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { EXCHANGE_CHANNELS } from "../../contract/ipc-contract.ts";
import { EXPORT_MAX_BYTES, exchangeRoutes } from "./exchange-routes.ts";
import type { ExchangeService } from "./exchange-service.ts";

const service: ExchangeService = {
  importDxf: vi.fn(() =>
    Promise.resolve(ok({ layers: [], bodies: [], skipped: {}, unitScale: 1, truncated: false })),
  ),
  importImage: vi.fn(() => Promise.resolve(ok({ mime: "image/png" as const, data: "" }))),
  exportFile: vi.fn(() => Promise.resolve(ok(null))),
  importSkp: vi.fn(() =>
    Promise.resolve(ok({ groups: [], outline: [], height: 0, origin: { x: 0, y: 0, z: 0 } })),
  ),
  exportSkp: vi.fn(() => Promise.resolve(ok(null))),
  importModel: vi.fn(() => Promise.resolve(ok({ data: new Uint8Array(), outline: [], height: 1 }))),
};

/** Claims to be over the limit without allocating it. */
class Huge extends Uint8Array {
  override get byteLength(): number {
    return EXPORT_MAX_BYTES + 1;
  }
}

const routeOf = (channel: string) => {
  const found = exchangeRoutes(service).find((route) => route.channel === channel);
  if (found === undefined) throw new Error(channel);
  return found;
};

describe("exchange routes", () => {
  it("takes no payload for imports", async () => {
    const dxf = routeOf(EXCHANGE_CHANNELS.importDxf);
    expect(dxf.payload.safeParse({ path: "C:/x" }).success).toBe(false);
    await dxf.handle(undefined);
    await routeOf(EXCHANGE_CHANNELS.importImage).handle(undefined);
    expect(service.importDxf).toHaveBeenCalled();
    expect(service.importImage).toHaveBeenCalled();
  });

  it("accepts only a known format with text or bytes under the limit", async () => {
    const route = routeOf(EXCHANGE_CHANNELS.exportFile);
    expect(route.payload.safeParse({ format: "dxf", data: "0\nEOF\n" }).success).toBe(true);
    expect(route.payload.safeParse({ format: "pdf", data: new Uint8Array(4) }).success).toBe(true);
    expect(route.payload.safeParse({ format: "csv", data: "a;b\r\n" }).success).toBe(true);
    expect(route.payload.safeParse({ format: "xlsx", data: new Uint8Array(4) }).success).toBe(true);
    expect(route.payload.safeParse({ format: "skp", data: "x" }).success).toBe(false);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
    expect(route.payload.safeParse({ format: "png", data: png }).success).toBe(true);
    expect(route.payload.safeParse({ format: "png", data: "x" }).success).toBe(false);
    expect(route.payload.safeParse({ format: "png", data: new Uint8Array(9) }).success).toBe(false);
    expect(route.payload.safeParse({ format: "exe", data: "x" }).success).toBe(false);
    expect(route.payload.safeParse({ format: "dxf", data: 42 }).success).toBe(false);
    expect(route.payload.safeParse({ format: "pdf", data: new Huge(1) }).success).toBe(false);
    await route.handle({ format: "dxf", data: "x" });
    expect(service.exportFile).toHaveBeenCalledWith("dxf", "x");
  });

  it("validates SketchUp exports and takes no payload to import", async () => {
    const route = routeOf(EXCHANGE_CHANNELS.exportSkp);
    const group = { name: "Walls", color: [1, 2, 3], positions: [0, 0, 0, 1, 0, 0, 0, 1, 0] };
    const good = { groups: [{ ...group, indices: [0, 1, 2] }] };
    expect(route.payload.safeParse(good).success).toBe(true);
    expect(route.payload.safeParse({ groups: [{ ...group, indices: [0, 1, 7] }] }).success).toBe(
      false,
    );
    expect(route.payload.safeParse({ groups: [] }).success).toBe(false);
    await route.handle(good);
    expect(service.exportSkp).toHaveBeenCalled();
    const read = routeOf(EXCHANGE_CHANNELS.importSkp);
    expect(read.payload.safeParse("C:/x.skp").success).toBe(false);
    await read.handle(undefined);
    expect(service.importSkp).toHaveBeenCalled();
    const model = routeOf(EXCHANGE_CHANNELS.importModel);
    expect(model.payload.safeParse("C:/x.glb").success).toBe(false);
    await model.handle(undefined);
    expect(service.importModel).toHaveBeenCalled();
  });
});
