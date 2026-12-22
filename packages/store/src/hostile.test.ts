// The .grafita file is hostile input (SEC-24): tampered rows must be refused, never trusted.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { migrate } from "./migrations.ts";
import { readModel, writeModel } from "./model-io.ts";
import { openDatabase } from "./sqlite.ts";
import { sampleModel, tempDir } from "./testing/fixtures.ts";
import { createVersion, readVersion } from "./versions.ts";

const fresh = () => {
  const db = openDatabase(join(tempDir(), "t.grafita"));
  migrate(db);
  writeModel(db, sampleModel(2));
  return db;
};

describe("tampered project file", () => {
  it("refuses broken JSON in rows and in the project record", () => {
    const db = fresh();
    db.exec("UPDATE elements SET data = '{not json'");
    expect(!readModel(db).ok).toBe(true);
    db.close();

    const db2 = fresh();
    db2.exec("UPDATE meta SET value = '{oops' WHERE key = 'project'");
    const r = readModel(db2);
    expect(!r.ok && r.error.code).toBe("corrupt-json");
    db2.exec("DELETE FROM meta WHERE key = 'project'");
    expect(!readModel(db2).ok).toBe(true);
    db2.close();
  });

  it("refuses rows that fail the schema", () => {
    const db = fresh();
    db.exec(`UPDATE elements SET data = '{"id":"x","kind":"","levelId":"y","props":{}}'`);
    const r = readModel(db);
    expect(!r.ok && r.error.code).toBe("invalid-snapshot");
    db.close();
  });

  it("refuses a corrupt version snapshot", () => {
    const db = fresh();
    createVersion(db, { id: "v", name: "x", createdAt: "2026-12-22" }, sampleModel(1));
    db.prepare("UPDATE versions SET snapshot = ? WHERE id = 'v'").run(Buffer.from("garbage"));
    const r = readVersion(db, "v");
    expect(!r.ok && r.error.code).toBe("corrupt-json");
    db.close();
  });
});
