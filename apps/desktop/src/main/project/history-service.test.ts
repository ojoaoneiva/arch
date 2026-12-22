import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findRecoverable } from "@grafita/store";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createHistoryService } from "./history-service.ts";
import { createProjectService, type ProjectService } from "./project-service.ts";

let dir: string;
const opened: ProjectService[] = [];
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "grafita-history-"));
});
afterEach(async () => {
  await Promise.all(opened.splice(0).map((files) => files.close()));
  rmSync(dir, { recursive: true, force: true });
});

const projects = (work = join(dir, "work")): ProjectService => {
  const files = createProjectService(work, {
    chooseProjectToOpen: () => Promise.resolve(undefined),
    chooseSaveLocation: () => Promise.resolve(join(dir, "casa")),
  });
  opened.push(files);
  return files;
};

const fixedNow = () => new Date("2026-12-22T12:00:00Z");

describe("history service", () => {
  it("keeps named versions and restores one", async () => {
    const files = projects();
    const history = createHistoryService(files, [], fixedNow);
    expect(await history.listVersions()).toEqual({ ok: false, error: { code: "no-project" } });
    const created = await files.create("Casa");
    if (!created.ok) throw new Error("create");
    const list = await history.createVersion("Estudo 1", created.value.snapshot);
    if (!list.ok) throw new Error("version");
    expect(list.value).toEqual([
      expect.objectContaining({ name: "Estudo 1", createdAt: "2026-12-22T12:00:00.000Z" }),
    ]);
    const restored = await history.restoreVersion(list.value[0]?.id ?? "");
    expect(restored.ok && restored.value.snapshot.project.name).toBe("Casa");
    const missing = await history.restoreVersion("00000000-0000-4000-8000-000000000009");
    expect(missing).toEqual({ ok: false, error: { code: "not-found" } });
    expect(await history.createVersion("x", { bad: true })).toEqual({
      ok: false,
      error: { code: "invalid-request" },
    });
  });

  it("offers the working copies of a crash by id and file name only", async () => {
    const work = join(dir, "work");
    const crashed = projects(work);
    const created = await crashed.create("Casa");
    if (!created.ok) throw new Error("create");
    await crashed.saveAs(created.value.snapshot);
    crashed.current()?.suspend();
    opened.splice(opened.indexOf(crashed), 1);

    const files = projects(work);
    const history = createHistoryService(files, findRecoverable(work));
    const list = await history.listRecoverable();
    if (!list.ok) throw new Error("list");
    expect(list.value).toEqual([expect.objectContaining({ title: "casa.grafita" })]);
    expect(JSON.stringify(list.value)).not.toContain(dir.replaceAll("\\", "\\\\"));
    const recovered = await history.recover(list.value[0]?.id ?? "");
    expect(recovered.ok && recovered.value.title).toBe("casa.grafita");
    expect(files.current()).toBeDefined();
    expect(await history.recover(list.value[0]?.id ?? "")).toEqual({
      ok: false,
      error: { code: "not-found" },
    });
  });
});
