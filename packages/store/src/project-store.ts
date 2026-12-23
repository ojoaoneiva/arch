/**
 * ProjectStore (doc 04, Revit-like model): edits go to a working copy in the app's folder;
 * Save copies it atomically onto the project file and rotates backups; a leftover working copy
 * after a crash is offered for recovery. The project file itself is never edited in place.
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { basename, dirname, join } from "node:path";
import { cleanCopy, err, ok, type Model, type Result } from "@grafita/core";
import { migrate, type MigrationError } from "./migrations.ts";
import { readModel, writeModel, type ReadError } from "./model-io.ts";
import { isIntact, openDatabase, type Database } from "./sqlite.ts";
import { createVersion, listVersions, readVersion, type VersionInfo } from "./versions.ts";

/** Project files larger than this are refused before opening (SEC-24). */
export const MAX_PROJECT_BYTES = 4 * 1024 * 1024 * 1024;
export const BACKUP_COUNT = 3;

export type StoreError =
  | MigrationError
  | ReadError
  | { readonly code: "file-too-large" | "corrupt-file" | "not-found"; readonly path: string }
  | { readonly code: "version-not-found" };

export interface OpenProject {
  readonly workPath: string;
  readonly projectPath: () => string | undefined;
  readonly load: () => Result<Model, StoreError>;
  readonly write: (model: Model) => void;
  /** Atomic save onto `target` (defaults to the opened project path). */
  readonly save: (target?: string) => Result<string, StoreError>;
  readonly createVersion: (info: VersionInfo, model: Model) => void;
  readonly listVersions: () => readonly VersionInfo[];
  readonly readVersion: (id: string) => Result<Model, StoreError>;
  /** Closes the database but keeps the working copy for recovery (forced shutdown). */
  readonly suspend: () => void;
  /** Closes and deletes the working copy (SEC-08). */
  readonly close: () => void;
}

interface Marker {
  readonly projectPath: string | null;
  readonly workPath: string;
}

const markerPath = (workPath: string): string => `${workPath}.json`;

/** Opens a working copy, checks its integrity and migrates it; closes it again on failure. */
const openVerified = (workPath: string): Result<Database, StoreError> => {
  const corrupt = err({ code: "corrupt-file", path: basename(workPath) } as const);
  let db: Database;
  try {
    db = openDatabase(workPath);
  } catch {
    return corrupt;
  }
  try {
    if (!isIntact(db)) throw new Error("integrity");
    const migrated = migrate(db);
    if (migrated.ok) return ok(db);
    db.close();
    return migrated;
  } catch {
    db.close();
    return corrupt;
  }
};

/** Copies the working copy onto `destination` atomically (temp file + rename), keeping backups. */
const saveAtomically = (db: Database, destination: string): void => {
  const temp = join(dirname(destination), `.${basename(destination)}.${randomUUID()}.tmp`);
  db.prepare("VACUUM INTO ?").run(temp);
  rotateBackups(destination);
  renameSync(temp, destination);
};

const openWorking = (
  workPath: string,
  projectPath: string | undefined,
): Result<OpenProject, StoreError> => {
  const opened = openVerified(workPath);
  if (!opened.ok) return opened;
  const db = opened.value;
  let current = projectPath;
  const writeMarker = (): void => {
    const marker: Marker = { projectPath: current ?? null, workPath };
    writeFileSync(markerPath(workPath), JSON.stringify(marker));
  };
  writeMarker();

  return ok({
    workPath,
    projectPath: () => current,
    load: () => readModel(db),
    write: (model) => {
      writeModel(db, model);
    },
    save: (target) => {
      const destination = target ?? current;
      if (destination === undefined) return err({ code: "not-found", path: "" });
      saveAtomically(db, destination);
      current = destination;
      writeMarker();
      return ok(destination);
    },
    createVersion: (info, model) => {
      createVersion(db, info, model);
    },
    listVersions: () => listVersions(db),
    readVersion: (id) => readVersion(db, id),
    suspend: () => {
      db.close();
    },
    close: () => {
      db.close();
      rmSync(workPath, { force: true });
      rmSync(markerPath(workPath), { force: true });
    },
  });
};

/** project.grafita -> .bak1 -> .bak2 -> .bak3 (oldest dropped). */
const rotateBackups = (destination: string): void => {
  if (!existsSync(destination)) return;
  for (let i = BACKUP_COUNT; i > 1; i -= 1) {
    const from = `${destination}.bak${String(i - 1)}`;
    if (existsSync(from)) renameSync(from, `${destination}.bak${String(i)}`);
  }
  copyFileSync(destination, `${destination}.bak1`);
};

const newWorkPath = (workDir: string): string => {
  mkdirSync(workDir, { recursive: true });
  return join(workDir, `${randomUUID()}.grafita-work`);
};

/** New, unsaved project. */
export const createProject = (workDir: string, model: Model): Result<OpenProject, StoreError> => {
  const opened = openWorking(newWorkPath(workDir), undefined);
  if (opened.ok) opened.value.write(model);
  return opened;
};

/**
 * "Salvar cópia limpa" (M4.8, SEC-05): `model` alone in a new file at `destination`, with no
 * version history and no asset nothing uses; the file is compacted like every save. Its working
 * copy is removed at once.
 */
export const saveCleanCopy = (
  workDir: string,
  model: Model,
  destination: string,
): Result<string, StoreError> => {
  const created = createProject(workDir, cleanCopy(model));
  if (!created.ok) return created;
  try {
    return created.value.save(destination);
  } finally {
    created.value.close();
  }
};

/** Opens an existing project file through a fresh working copy. */
export const openProject = (
  projectPath: string,
  workDir: string,
): Result<OpenProject, StoreError> => {
  if (!existsSync(projectPath)) return err({ code: "not-found", path: basename(projectPath) });
  if (statSync(projectPath).size > MAX_PROJECT_BYTES) {
    return err({ code: "file-too-large", path: basename(projectPath) });
  }
  const workPath = newWorkPath(workDir);
  copyFileSync(projectPath, workPath);
  const opened = openWorking(workPath, projectPath);
  if (!opened.ok) rmSync(workPath, { force: true });
  return opened;
};

export interface Recoverable {
  readonly workPath: string;
  readonly projectPath: string | undefined;
  readonly modifiedAt: Date;
}

/** Working copies left behind by a crash; the UI offers to recover them. */
export const findRecoverable = (workDir: string): readonly Recoverable[] => {
  if (!existsSync(workDir)) return [];
  const found: Recoverable[] = [];
  for (const name of readdirSync(workDir)) {
    if (!name.endsWith(".grafita-work.json")) continue;
    try {
      const marker = JSON.parse(readFileSync(join(workDir, name), "utf8")) as Partial<Marker>;
      const workPath = join(workDir, name.slice(0, -".json".length));
      if (!existsSync(workPath)) continue;
      found.push({
        workPath,
        projectPath: typeof marker.projectPath === "string" ? marker.projectPath : undefined,
        modifiedAt: statSync(workPath).mtime,
      });
    } catch {
      continue;
    }
  }
  return found;
};

export const recoverProject = (entry: Recoverable): Result<OpenProject, StoreError> =>
  openWorking(entry.workPath, entry.projectPath);
