import { ok } from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { HISTORY_CHANNELS } from "../../contract/ipc-contract.ts";
import { historyRoutes } from "./history-routes.ts";
import type { HistoryService } from "./history-service.ts";

const view = { title: null, snapshot: {} as never };
const service: HistoryService = {
  listVersions: vi.fn(() => Promise.resolve(ok([]))),
  createVersion: vi.fn(() => Promise.resolve(ok([]))),
  restoreVersion: vi.fn(() => Promise.resolve(ok(view))),
  listRecoverable: vi.fn(() => Promise.resolve(ok([]))),
  recover: vi.fn(() => Promise.resolve(ok(view))),
};
const ID = "00000000-0000-4000-8000-000000000001";

const routeOf = (channel: string) => {
  const found = historyRoutes(service).find((r) => r.channel === channel);
  if (found === undefined) throw new Error(channel);
  return found;
};

describe("history routes", () => {
  it("accepts only uuids as ids and a short name for a version", async () => {
    const restore = routeOf(HISTORY_CHANNELS.restoreVersion);
    expect(restore.payload.safeParse("../../etc").success).toBe(false);
    expect(restore.payload.safeParse(ID).success).toBe(true);
    const create = routeOf(HISTORY_CHANNELS.createVersion);
    expect(create.payload.safeParse({ name: " ", snapshot: {} }).success).toBe(false);
    expect(create.payload.safeParse({ name: "x".repeat(201), snapshot: {} }).success).toBe(false);
    await create.handle({ name: "Entrega", snapshot: {} });
    expect(service.createVersion).toHaveBeenCalledWith("Entrega", {});
    for (const channel of Object.values(HISTORY_CHANNELS)) await routeOf(channel).handle(ID);
    expect(service.recover).toHaveBeenCalledWith(ID);
  });
});
