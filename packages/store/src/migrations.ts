/**
 * File schema and migrations (doc 04): `schemaVersion` is mandatory; each migration is vN -> vN+1.
 * A file newer than the app is refused, never touched.
 */
import { err, ok, STANDARD_TYPES, type Result } from "@grafita/core";
import { inTransaction, type Database } from "./sqlite.ts";

/** SQL literal of our own constant data (never of user input): single quotes doubled. */
const sqlText = (value: string): string => `'${value.replaceAll("'", "''")}'`;

/** v4 seeds the standard types, so projects made before M2 get the same wall types. */
const seedTypes = STANDARD_TYPES.map(
  (type) =>
    `INSERT INTO types (id, data) VALUES (${sqlText(type.id)}, ${sqlText(JSON.stringify(type))});`,
).join("\n");

/** Ordered migrations; index i migrates from version i to i + 1. */
export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
   CREATE TABLE levels (id TEXT PRIMARY KEY, data TEXT NOT NULL);
   CREATE TABLE elements (
     id TEXT PRIMARY KEY,
     kind TEXT NOT NULL,
     level_id TEXT NOT NULL REFERENCES levels(id),
     data TEXT NOT NULL
   );
   CREATE INDEX elements_by_level ON elements(level_id);
   CREATE INDEX elements_by_kind ON elements(kind);
   CREATE TABLE versions (
     id TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     created_at TEXT NOT NULL,
     snapshot BLOB NOT NULL
   );`,
  // v2 (M1.4): drawing layers and block definitions.
  `CREATE TABLE layers (id TEXT PRIMARY KEY, data TEXT NOT NULL);
   CREATE TABLE blocks (id TEXT PRIMARY KEY, data TEXT NOT NULL);`,
  // v3 (M1.7): files kept inside the project (base images), as bytes.
  `CREATE TABLE assets (id TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL);`,
  // v4 (M2): element types (wall types), seeded with the standard ones.
  `CREATE TABLE types (id TEXT PRIMARY KEY, data TEXT NOT NULL);
   ${seedTypes}`,
  // v5 (M3): saved views and sheets.
  `CREATE TABLE views (id TEXT PRIMARY KEY, data TEXT NOT NULL);
   CREATE TABLE sheets (id TEXT PRIMARY KEY, data TEXT NOT NULL);`,
];

export const CURRENT_SCHEMA_VERSION = MIGRATIONS.length;

export type MigrationError =
  | { readonly code: "file-too-new"; readonly fileVersion: number }
  | { readonly code: "not-a-project"; readonly reason: string };

export const readSchemaVersion = (db: Database): Result<number, MigrationError> => {
  const table = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'meta'")
    .get();
  if (table === undefined) {
    const other = db.prepare("SELECT count(*) AS n FROM sqlite_master").get() as { n: number };
    return other.n === 0 ? ok(0) : err({ code: "not-a-project", reason: "missing meta table" });
  }
  const row = db.prepare("SELECT value FROM meta WHERE key = 'schemaVersion'").get() as
    { value: string } | undefined;
  const version = Number(row?.value);
  if (!Number.isInteger(version) || version < 1) {
    return err({ code: "not-a-project", reason: "invalid schemaVersion" });
  }
  return ok(version);
};

/** Brings the file to the current schema. `migrations` is injectable for tests of future versions. */
export const migrate = (
  db: Database,
  migrations: readonly string[] = MIGRATIONS,
): Result<number, MigrationError> => {
  const current = readSchemaVersion(db);
  if (!current.ok) return current;
  if (current.value > migrations.length) {
    return err({ code: "file-too-new", fileVersion: current.value });
  }
  for (let version = current.value; version < migrations.length; version += 1) {
    inTransaction(db, () => {
      db.exec(migrations[version] ?? "");
      db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('schemaVersion', ?)").run(
        String(version + 1),
      );
    });
  }
  return ok(migrations.length);
};
