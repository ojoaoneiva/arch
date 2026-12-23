import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createProjectService,
  type ProjectDialogs,
  type ProjectService,
} from "./project-service.ts";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "grafita-service-"));
});
const opened: ProjectService[] = [];
afterEach(async () => {
  // Close every project first: Windows keeps open SQLite files locked.
  await Promise.all(opened.splice(0).map((files) => files.close()));
  rmSync(dir, { recursive: true, force: true });
});

const dialogs = (path: string | undefined): ProjectDialogs => ({
  chooseProjectToOpen: () => Promise.resolve(path),
  chooseSaveLocation: () => Promise.resolve(path),
});
const service = (path: string | undefined): ProjectService => {
  const files = createProjectService(join(dir, "work"), dialogs(path));
  opened.push(files);
  return files;
};

describe("project service", () => {
  it("creates, saves with the extension added and reopens without exposing the folder", async () => {
    const files = service(join(dir, "casa"));
    const created = await files.create("Casa");
    if (!created.ok) throw new Error("create failed");
    expect(created.value.title).toBeNull();

    const saved = await files.saveAs(created.value.snapshot);
    expect(saved).toMatchObject({ ok: true, value: { title: "casa.grafita" } });
    const again = await files.save(created.value.snapshot);
    expect(again).toMatchObject({ ok: true, value: { title: "casa.grafita" } });
    await files.close();

    const reopened = await service(join(dir, "casa.grafita")).open();
    expect(reopened).toMatchObject({
      ok: true,
      value: { title: "casa.grafita", snapshot: { project: { name: "Casa" } } },
    });
    expect(JSON.stringify(reopened)).not.toContain(dir);
  });

  it("asks where to save the first time", async () => {
    const files = service(join(dir, "novo.grafita"));
    const created = await files.create("Novo");
    if (!created.ok) throw new Error("create failed");
    expect(await files.save(created.value.snapshot)).toMatchObject({
      ok: true,
      value: { title: "novo.grafita" },
    });
  });

  it("reports cancelled dialogs, missing projects and invalid snapshots", async () => {
    const files = service(undefined);
    expect(await files.save({})).toEqual({ ok: false, error: { code: "no-project" } });
    expect(await files.open()).toEqual({ ok: false, error: { code: "cancelled" } });
    const created = await files.create("X");
    if (!created.ok) throw new Error("create failed");
    expect(await files.saveAs(created.value.snapshot)).toEqual({
      ok: false,
      error: { code: "cancelled" },
    });
    expect(await files.save({ version: 99 })).toEqual({
      ok: false,
      error: { code: "invalid-request" },
    });
  });

  it("refuses a file that is not a project", async () => {
    const garbage = join(dir, "lixo.grafita");
    writeFileSync(garbage, "not sqlite at all");
    expect(await service(garbage).open()).toEqual({ ok: false, error: { code: "corrupt-file" } });
    expect(await service(join(dir, "missing.grafita")).open()).toEqual({
      ok: false,
      error: { code: "not-found" },
    });
  });

  it("saves a clean copy elsewhere, never onto the open project", async () => {
    const path = join(dir, "casa.grafita");
    const files = service(path);
    expect(await files.saveCleanCopy({})).toEqual({ ok: false, error: { code: "no-project" } });
    const created = await files.create("Casa");
    if (!created.ok) throw new Error("create failed");
    expect(await files.saveCleanCopy({ version: 99 })).toEqual({
      ok: false,
      error: { code: "invalid-request" },
    });
    await files.saveAs(created.value.snapshot);
    expect(await files.saveCleanCopy(created.value.snapshot)).toEqual({
      ok: false,
      error: { code: "invalid-request" },
    });
    const other = createProjectService(join(dir, "work"), {
      chooseProjectToOpen: () => Promise.resolve(path),
      chooseSaveLocation: () => Promise.resolve(join(dir, "limpa")),
    });
    opened.push(other);
    await other.open();
    expect(await other.saveCleanCopy(created.value.snapshot)).toEqual({ ok: true, value: null });
    const cancelled = service(undefined);
    await cancelled.create("X");
    expect(await cancelled.saveCleanCopy(created.value.snapshot)).toEqual({
      ok: false,
      error: { code: "cancelled" },
    });
    const reopened = await service(join(dir, "limpa.grafita")).open();
    expect(reopened.ok).toBe(true);
  });
});
