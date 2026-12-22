/**
 * The whole surface between renderer and main process (SEC-13): five channels, no paths.
 * Shared by preload (sender) and main (handler); main validates every payload again.
 */
import type { ProjectFiles } from "@grafita/core";

export const IPC_CHANNELS = {
  create: "project:create",
  open: "project:open",
  save: "project:save",
  saveAs: "project:save-as",
  close: "project:close",
} as const satisfies Record<keyof ProjectFiles, string>;

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];

/** Name of the object the preload exposes on `window`. */
export const API_KEY = "grafita";

export interface GrafitaApi {
  readonly project: ProjectFiles;
}
