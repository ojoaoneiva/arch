/** Named versions (doc 04): full compressed snapshots inside the same file, restorable. */
import { gunzipSync, gzipSync } from "node:zlib";
import { err, fromSnapshot, toSnapshot, type Model, type Result } from "@grafita/core";
import type { ReadError } from "./model-io.ts";
import type { Database } from "./sqlite.ts";

export interface VersionInfo {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
}

/** Decompressed snapshots larger than this are refused (zip-bomb guard, SEC-24). */
const MAX_SNAPSHOT_BYTES = 512 * 1024 * 1024;

export const createVersion = (db: Database, info: VersionInfo, model: Model): void => {
  const blob = gzipSync(Buffer.from(JSON.stringify(toSnapshot(model)), "utf8"));
  db.prepare("INSERT INTO versions (id, name, created_at, snapshot) VALUES (?, ?, ?, ?)").run(
    info.id,
    info.name,
    info.createdAt,
    blob,
  );
};

export const listVersions = (db: Database): readonly VersionInfo[] =>
  (
    db.prepare("SELECT id, name, created_at FROM versions ORDER BY created_at").all() as {
      id: string;
      name: string;
      created_at: string;
    }[]
  ).map((r) => ({ id: r.id, name: r.name, createdAt: r.created_at }));

export const readVersion = (
  db: Database,
  id: string,
): Result<Model, ReadError | { readonly code: "version-not-found" }> => {
  const row = db.prepare("SELECT snapshot FROM versions WHERE id = ?").get(id) as
    { snapshot?: unknown } | undefined;
  if (!(row?.snapshot instanceof Uint8Array)) return err({ code: "version-not-found" });
  try {
    const json = gunzipSync(row.snapshot, { maxOutputLength: MAX_SNAPSHOT_BYTES }).toString("utf8");
    return fromSnapshot(JSON.parse(json));
  } catch {
    return err({ code: "corrupt-json" });
  }
};
