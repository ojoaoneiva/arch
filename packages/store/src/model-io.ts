/** Reads and writes the model in the project tables. Reading validates everything (SEC-24). */
import {
  fromSnapshot,
  toSnapshot,
  type Model,
  type Result,
  type SnapshotError,
} from "@grafita/core";
import { err } from "@grafita/core";
import { inTransaction, type Database } from "./sqlite.ts";

/** Replaces the stored model in one transaction. Incremental writes by ChangeSet come later. */
export const writeModel = (db: Database, model: Model): void => {
  const snapshot = toSnapshot(model);
  inTransaction(db, () => {
    db.exec("DELETE FROM elements; DELETE FROM levels;");
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('project', ?)").run(
      JSON.stringify(snapshot.project),
    );
    const insertLevel = db.prepare("INSERT INTO levels (id, data) VALUES (?, ?)");
    for (const level of snapshot.levels) insertLevel.run(level.id, JSON.stringify(level));
    const insertElement = db.prepare(
      "INSERT INTO elements (id, kind, level_id, data) VALUES (?, ?, ?, ?)",
    );
    for (const element of snapshot.elements) {
      insertElement.run(element.id, element.kind, element.levelId, JSON.stringify(element));
    }
  });
};

export type ReadError = SnapshotError | { readonly code: "corrupt-json" };

const parseRows = (rows: readonly unknown[]): unknown[] | undefined => {
  const out: unknown[] = [];
  for (const row of rows) {
    const data = (row as { data?: unknown }).data;
    if (typeof data !== "string") return undefined;
    try {
      out.push(JSON.parse(data));
    } catch {
      return undefined;
    }
  }
  return out;
};

export const readModel = (db: Database): Result<Model, ReadError> => {
  const projectRow = db.prepare("SELECT value FROM meta WHERE key = 'project'").get() as
    { value?: unknown } | undefined;
  const levels = parseRows(db.prepare("SELECT data FROM levels").all());
  const elements = parseRows(db.prepare("SELECT data FROM elements").all());
  if (typeof projectRow?.value !== "string" || levels === undefined || elements === undefined) {
    return err({ code: "corrupt-json" });
  }
  let project: unknown;
  try {
    project = JSON.parse(projectRow.value);
  } catch {
    return err({ code: "corrupt-json" });
  }
  return fromSnapshot({ version: 1, project, levels, elements });
};
