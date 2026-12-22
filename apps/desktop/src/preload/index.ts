/**
 * Preload (sandboxed): exposes exactly the project, exchange and error reporting calls (SEC-13).
 * No ipcRenderer, fs or shell ever reaches the page.
 */
import { contextBridge, ipcRenderer } from "electron";
import type { ExchangeFiles, ProjectFiles } from "@grafita/core";
import {
  API_KEY,
  DIAGNOSTICS_CHANNELS,
  EXCHANGE_CHANNELS,
  IPC_CHANNELS,
  type GrafitaApi,
} from "../contract/ipc-contract.ts";

const invoke = (channel: string, payload?: unknown): Promise<never> =>
  ipcRenderer.invoke(channel, payload) as Promise<never>;

const project: ProjectFiles = {
  create: (name) => invoke(IPC_CHANNELS.create, name),
  open: () => invoke(IPC_CHANNELS.open),
  save: (snapshot) => invoke(IPC_CHANNELS.save, snapshot),
  saveAs: (snapshot) => invoke(IPC_CHANNELS.saveAs, snapshot),
  close: () => invoke(IPC_CHANNELS.close),
};

const exchange: ExchangeFiles = {
  importDxf: () => invoke(EXCHANGE_CHANNELS.importDxf),
  importImage: () => invoke(EXCHANGE_CHANNELS.importImage),
  exportFile: (format, data) => invoke(EXCHANGE_CHANNELS.exportFile, { format, data }),
};

const diagnostics: GrafitaApi["diagnostics"] = {
  reportError: (where, message) => {
    void ipcRenderer.invoke(DIAGNOSTICS_CHANNELS.reportError, { where, message });
  },
};

const api: GrafitaApi = Object.freeze({
  project: Object.freeze(project),
  exchange: Object.freeze(exchange),
  diagnostics: Object.freeze(diagnostics),
});
contextBridge.exposeInMainWorld(API_KEY, api);
