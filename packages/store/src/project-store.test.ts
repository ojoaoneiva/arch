import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  STANDARD_TYPES,
  type AssetId,
  type LevelId,
  type SheetId,
  type ViewId,
} from "@grafita/core";
import { describe, expect, it } from "vitest";
import { migrate, readSchemaVersion, CURRENT_SCHEMA_VERSION, MIGRATIONS } from "./migrations.ts";
import { readModel } from "./model-io.ts";
import {
  createProject,
  findRecoverable,
  openProject,
  recoverProject,
  MAX_PROJECT_BYTES,
} from "./project-store.ts";
import { openDatabase } from "./sqlite.ts";
import { plain, sampleModel, tempDir } from "./testing/fixtures.ts";

const must = <T>(r: { ok: true; value: T } | { ok: false; error: unknown }): T => {
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
};

describe("project store", () => {
  it("round-trips the model through save and reopen", () => {
    const dir = tempDir();
    const model = sampleModel(50);
    const project = must(createProject(join(dir, "work"), model));
    const file = join(dir, "casa.grafita");
    must(project.save(file));
    project.close();
    const reopened = must(openProject(file, join(dir, "work")));
    expect(plain(must(reopened.load()))).toEqual(plain(model));
    reopened.close();
  });

  it("keeps saved views and sheets (schema v5)", () => {
    const dir = tempDir();
    const base = sampleModel(1);
    const view = {
      id: "00000000-0000-4000-8000-0000000000b1" as ViewId,
      name: "Planta",
      kind: "plan" as const,
      levelId: [...base.levels.keys()][0] as LevelId,
      template: "general" as const,
      style: "technical" as const,
      scale: 50,
      hidden: [],
    };
    const sheet = {
      id: "00000000-0000-4000-8000-0000000000b2" as SheetId,
      number: "01",
      name: "Planta",
      size: "A3" as const,
      viewports: [{ view: view.id, center: { x: 200, y: 150 } }],
      revision: "R00",
      date: "",
    };
    const model = {
      ...base,
      views: new Map([[view.id, view]]),
      sheets: new Map([[sheet.id, sheet]]),
    };
    const project = must(createProject(join(dir, "work"), model));
    const file = join(dir, "vistas.grafita");
    must(project.save(file));
    project.close();
    const reopened = must(openProject(file, join(dir, "work")));
    expect(plain(must(reopened.load()))).toEqual(plain(model));
    reopened.close();
  });

  it("keeps base images as bytes and gives them back as base64", () => {
    const dir = tempDir();
    const id = "00000000-0000-4000-8000-0000000000aa" as AssetId;
    const asset = { id, mime: "image/png" as const, data: "iVBORw0KGgo=" };
    const model = { ...sampleModel(1), assets: new Map([[id, asset]]) };
    const project = must(createProject(join(dir, "work"), model));
    const file = join(dir, "imagem.grafita");
    must(project.save(file));
    project.close();
    const reopened = must(openProject(file, join(dir, "work")));
    expect([...must(reopened.load()).assets.values()]).toEqual([asset]);
    reopened.close();
  });

  it("edits the working copy only until Save, and rotates backups", () => {
    const dir = tempDir();
    const work = join(dir, "work");
    const file = join(dir, "casa.grafita");
    const first = must(createProject(work, sampleModel(1, "v1")));
    must(first.save(file));
    first.close();

    const project = must(openProject(file, work));
    project.write(sampleModel(2, "v2"));
    const untouched = must(openProject(file, work));
    expect(must(untouched.load()).project.name).toBe("v1");
    untouched.close();

    for (const name of ["v2", "v3", "v4", "v5"]) {
      project.write(sampleModel(2, name));
      must(project.save());
    }
    expect(existsSync(`${file}.bak1`)).toBe(true);
    expect(existsSync(`${file}.bak3`)).toBe(true);
    expect(existsSync(`${file}.bak4`)).toBe(false);
    const bak1 = must(openProject(`${file}.bak1`, work));
    expect(must(bak1.load()).project.name).toBe("v4");
    bak1.close();
    project.close();
    expect(readdirSync(work).filter((n) => n.includes("grafita-work"))).toEqual([]);
  });

  it("offers recovery of a working copy left by a crash", () => {
    const dir = tempDir();
    const work = join(dir, "work");
    const file = join(dir, "casa.grafita");
    const project = must(createProject(work, sampleModel(1, "saved")));
    must(project.save(file));
    project.write(sampleModel(3, "unsaved"));
    project.suspend(); // simulate a crash: working copy left behind
    const found = findRecoverable(work);
    expect(found).toHaveLength(1);
    expect(found[0]?.projectPath).toBe(file);
    const entry = found[0];
    if (entry === undefined) throw new Error("no entry");
    const recovered = must(recoverProject(entry));
    expect(must(recovered.load()).project.name).toBe("unsaved");
    recovered.close();
    expect(findRecoverable(work)).toHaveLength(0);
  });

  it("keeps named versions inside the file", () => {
    const dir = tempDir();
    const project = must(createProject(join(dir, "work"), sampleModel(5)));
    project.createVersion(
      { id: "v1", name: "Entrega 1", createdAt: "2026-12-22T10:00:00Z" },
      sampleModel(5, "Entrega"),
    );
    expect(project.listVersions().map((v) => v.name)).toEqual(["Entrega 1"]);
    expect(must(project.readVersion("v1")).project.name).toBe("Entrega");
    const missing = project.readVersion("nope");
    expect(!missing.ok && missing.error.code).toBe("version-not-found");
    project.close();
  });

  it("refuses files that are not projects, corrupt, too new or missing", () => {
    const dir = tempDir();
    const work = join(dir, "work");
    const garbage = join(dir, "lixo.grafita");
    writeFileSync(garbage, "this is not sqlite".repeat(200));
    const corrupt = openProject(garbage, work);
    expect(!corrupt.ok && corrupt.error.code).toBe("corrupt-file");
    expect(readdirSync(work).filter((n) => n.endsWith(".grafita-work"))).toEqual([]);

    const other = join(dir, "other.db");
    const db = openDatabase(other);
    db.exec("CREATE TABLE x (a INTEGER)");
    db.close();
    const notProject = openProject(other, work);
    expect(!notProject.ok && notProject.error.code).toBe("not-a-project");

    const future = join(dir, "future.grafita");
    const f = openDatabase(future);
    expect(migrate(f).ok).toBe(true);
    f.prepare("UPDATE meta SET value = ? WHERE key = 'schemaVersion'").run(
      String(CURRENT_SCHEMA_VERSION + 1),
    );
    f.close();
    const tooNew = openProject(future, work);
    expect(!tooNew.ok && tooNew.error.code).toBe("file-too-new");

    const missing = openProject(join(dir, "nao-existe.grafita"), work);
    expect(!missing.ok && missing.error.code).toBe("not-found");
    expect(MAX_PROJECT_BYTES).toBeGreaterThan(1e9);
  });

  it("migrates step by step and records schemaVersion", () => {
    const dir = tempDir();
    const db = openDatabase(join(dir, "m.grafita"));
    const v1 = ["CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)"];
    expect(migrate(db, v1)).toEqual({ ok: true, value: 1 });
    expect(readSchemaVersion(db)).toEqual({ ok: true, value: 1 });
    const v2 = [...v1, "CREATE TABLE extra (id TEXT)"];
    expect(migrate(db, v2)).toEqual({ ok: true, value: 2 });
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    expect(tables.map((t) => (t as { name: string }).name)).toContain("extra");
    db.close();
  });

  it("opens a v1 file (before layers and blocks) with the current schema", () => {
    const db = openDatabase(join(tempDir(), "v1.grafita"));
    expect(migrate(db, MIGRATIONS.slice(0, 1)).ok).toBe(true);
    const level = { id: "00000000-0000-4000-8000-000000000001", name: "T", elevation: 0 };
    const element = {
      id: "00000000-0000-4000-8000-000000000002",
      kind: "detail-line",
      levelId: level.id,
      props: { start: { x: 0, y: 0 }, end: { x: 1, y: 0 } },
    };
    const project = { id: "00000000-0000-4000-8000-000000000003", name: "Casa" };
    db.prepare("INSERT INTO meta (key, value) VALUES ('project', ?)").run(JSON.stringify(project));
    db.prepare("INSERT INTO levels (id, data) VALUES (?, ?)").run(level.id, JSON.stringify(level));
    db.prepare("INSERT INTO elements (id, kind, level_id, data) VALUES (?, ?, ?, ?)").run(
      element.id,
      element.kind,
      level.id,
      JSON.stringify(element),
    );
    expect(migrate(db)).toEqual({ ok: true, value: CURRENT_SCHEMA_VERSION });
    const model = readModel(db);
    expect(model.ok && model.value.elements.size).toBe(1);
    // v4 seeded the standard wall types into the old file.
    expect(model.ok && model.value.types.size).toBe(STANDARD_TYPES.length);
    expect(model.ok && model.value.layers.size).toBe(0);
    db.close();
  });
});
