import { ok } from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { EXCHANGE_CHANNELS } from "../../contract/ipc-contract.ts";
import { EXPORT_MAX_BYTES, exchangeRoutes } from "./exchange-routes.ts";
import type { ExchangeService } from "./exchange-service.ts";

const service: ExchangeService = {
  importDxf: vi.fn(() =>
    Promise.resolve(ok({ layers: [], bodies: [], skipped: {}, unitScale: 1, truncated: false })),
  ),
  importImage: vi.fn(() =>
    Promise.resolve(ok({ mime: "image/png" as const, bytes: new Uint8Array() })),
  ),
  exportFile: vi.fn(() => Promise.resolve(ok(null))),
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
    expect(route.payload.safeParse({ format: "exe", data: "x" }).success).toBe(false);
    expect(route.payload.safeParse({ format: "dxf", data: 42 }).success).toBe(false);
    expect(route.payload.safeParse({ format: "pdf", data: new Huge(1) }).success).toBe(false);
    await route.handle({ format: "dxf", data: "x" });
    expect(service.exportFile).toHaveBeenCalledWith("dxf", "x");
  });
});
