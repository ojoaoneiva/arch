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
    db.exec(
      "DELETE FROM elements; DELETE FROM levels; DELETE FROM layers; DELETE FROM blocks; " +
        "DELETE FROM assets; DELETE FROM types; DELETE FROM views; DELETE FROM sheets;",
    );
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('project', ?)").run(
      JSON.stringify(snapshot.project),
    );
    const insertLevel = db.prepare("INSERT INTO levels (id, data) VALUES (?, ?)");
    for (const level of snapshot.levels) insertLevel.run(level.id, JSON.stringify(level));
    const insertLayer = db.prepare("INSERT INTO layers (id, data) VALUES (?, ?)");
    for (const layer of snapshot.layers) insertLayer.run(layer.id, JSON.stringify(layer));
    const insertBlock = db.prepare("INSERT INTO blocks (id, data) VALUES (?, ?)");
    for (const block of snapshot.blocks) insertBlock.run(block.id, JSON.stringify(block));
    const insertAsset = db.prepare("INSERT INTO assets (id, mime, data) VALUES (?, ?, ?)");
    for (const asset of snapshot.assets) {
      insertAsset.run(asset.id, asset.mime, Buffer.from(asset.data, "base64"));
    }
    const insertType = db.prepare("INSERT INTO types (id, data) VALUES (?, ?)");
    for (const type of snapshot.types) insertType.run(type.id, JSON.stringify(type));
    const insertView = db.prepare("INSERT INTO views (id, data) VALUES (?, ?)");
    for (const view of snapshot.views) insertView.run(view.id, JSON.stringify(view));
    const insertSheet = db.prepare("INSERT INTO sheets (id, data) VALUES (?, ?)");
    for (const sheet of snapshot.sheets) insertSheet.run(sheet.id, JSON.stringify(sheet));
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

/** Asset rows back to the snapshot's base64 form; undefined when a row is malformed. */
const readAssets = (rows: readonly unknown[]): unknown[] | undefined => {
  const out: unknown[] = [];
  for (const row of rows) {
    const { id, mime, data } = row as { id?: unknown; mime?: unknown; data?: unknown };
    if (!(data instanceof Uint8Array)) return undefined;
    out.push({ id, mime, data: Buffer.from(data).toString("base64") });
  }
  return out;
};

export const readModel = (db: Database): Result<Model, ReadError> => {
  const projectRow = db.prepare("SELECT value FROM meta WHERE key = 'project'").get() as
    { value?: unknown } | undefined;
  const levels = parseRows(db.prepare("SELECT data FROM levels").all());
  const elements = parseRows(db.prepare("SELECT data FROM elements").all());
  const layers = parseRows(db.prepare("SELECT data FROM layers").all());
  const blocks = parseRows(db.prepare("SELECT data FROM blocks").all());
  const assets = readAssets(db.prepare("SELECT id, mime, data FROM assets").all());
  const types = parseRows(db.prepare("SELECT data FROM types").all());
  const views = parseRows(db.prepare("SELECT data FROM views").all());
  const sheets = parseRows(db.prepare("SELECT data FROM sheets").all());
  const tables = [levels, elements, layers, blocks, assets, types, views, sheets];
  if (typeof projectRow?.value !== "string" || tables.some((rows) => rows === undefined)) {
    return err({ code: "corrupt-json" });
  }
  let project: unknown;
  try {
    project = JSON.parse(projectRow.value);
  } catch {
    return err({ code: "corrupt-json" });
  }
  return fromSnapshot({
    version: 5,
    project,
    levels,
    elements,
    layers,
    blocks,
    assets,
    types,
    views,
    sheets,
  });
};
