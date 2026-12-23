/** Public API of @grafita/store: the .grafita project file (SQLite) for Node/Electron. */
export {
  CURRENT_SCHEMA_VERSION,
  migrate,
  readSchemaVersion,
  type MigrationError,
} from "./migrations.ts";
export {
  BACKUP_COUNT,
  MAX_PROJECT_BYTES,
  createProject,
  findRecoverable,
  openProject,
  recoverProject,
  saveCleanCopy,
  type OpenProject,
  type Recoverable,
  type StoreError,
} from "./project-store.ts";
export type { VersionInfo } from "./versions.ts";
