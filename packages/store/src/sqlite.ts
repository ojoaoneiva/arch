/** Opens SQLite through Node's built-in driver (no native addon, no extra license). */
import { DatabaseSync } from "node:sqlite";

export type Database = DatabaseSync;

/** Opens a database with hardened settings: the file is untrusted input (SEC-24). */
export const openDatabase = (path: string): Database => {
  const db = new DatabaseSync(path, { allowExtension: false });
  try {
    db.exec("PRAGMA trusted_schema = OFF");
    db.exec("PRAGMA cell_size_check = ON");
    db.exec("PRAGMA foreign_keys = ON");
    db.exec("PRAGMA journal_mode = DELETE");
    return db;
  } catch (error) {
    db.close(); // release the file handle (Windows locks it otherwise)
    throw error;
  }
};

/** Runs `work` inside one SQLite transaction; rolls back on any exception. */
export const inTransaction = <T>(db: Database, work: () => T): T => {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
};

/** True when SQLite's structural check passes. */
export const isIntact = (db: Database): boolean => {
  const row = db.prepare("PRAGMA quick_check").get() as { quick_check?: unknown } | undefined;
  return row?.quick_check === "ok";
};
