/**
 * The whole surface between renderer and main process (SEC-13): fifteen channels, no paths.
 * Shared by preload (sender) and main (handler); main validates every payload again.
 */
import type { Diagnostics, ExchangeFiles, ProjectFiles, ProjectHistory } from "@grafita/core";

export const IPC_CHANNELS = {
  create: "project:create",
  open: "project:open",
  save: "project:save",
  saveAs: "project:save-as",
  saveCleanCopy: "project:save-clean-copy",
  close: "project:close",
} as const satisfies Record<keyof ProjectFiles, string>;

export const EXCHANGE_CHANNELS = {
  importDxf: "exchange:import-dxf",
  importImage: "exchange:import-image",
  importSkp: "exchange:import-skp",
  importModel: "exchange:import-model",
  exportSkp: "exchange:export-skp",
  exportFile: "exchange:export-file",
} as const satisfies Record<keyof ExchangeFiles, string>;

export const HISTORY_CHANNELS = {
  listVersions: "history:list-versions",
  createVersion: "history:create-version",
  restoreVersion: "history:restore-version",
  listRecoverable: "history:list-recoverable",
  recover: "history:recover",
} as const satisfies Record<keyof ProjectHistory, string>;

export const DIAGNOSTICS_CHANNELS = {
  reportError: "diagnostics:report-error",
} as const satisfies Record<keyof Diagnostics, string>;

export type IpcChannel =
  | (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS]
  | (typeof EXCHANGE_CHANNELS)[keyof typeof EXCHANGE_CHANNELS]
  | (typeof HISTORY_CHANNELS)[keyof typeof HISTORY_CHANNELS]
  | (typeof DIAGNOSTICS_CHANNELS)[keyof typeof DIAGNOSTICS_CHANNELS];

/** Name of the object the preload exposes on `window`. */
export const API_KEY = "grafita";

export interface GrafitaApi {
  readonly project: ProjectFiles;
  readonly exchange: ExchangeFiles;
  readonly history: ProjectHistory;
  readonly diagnostics: Diagnostics;
}
