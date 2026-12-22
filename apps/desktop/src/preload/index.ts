/**
 * Preload (sandboxed): exposes exactly the five project calls and nothing else (SEC-13).
 * No ipcRenderer, fs or shell ever reaches the page.
 */
import { contextBridge, ipcRenderer } from "electron";
import type { ProjectFiles } from "@grafita/core";
import { API_KEY, IPC_CHANNELS, type GrafitaApi } from "../contract/ipc-contract.ts";

const invoke = (channel: string, payload?: unknown): Promise<never> =>
  ipcRenderer.invoke(channel, payload) as Promise<never>;

const project: ProjectFiles = {
  create: (name) => invoke(IPC_CHANNELS.create, name),
  open: () => invoke(IPC_CHANNELS.open),
  save: (snapshot) => invoke(IPC_CHANNELS.save, snapshot),
  saveAs: (snapshot) => invoke(IPC_CHANNELS.saveAs, snapshot),
  close: () => invoke(IPC_CHANNELS.close),
};

const api: GrafitaApi = Object.freeze({ project: Object.freeze(project) });
contextBridge.exposeInMainWorld(API_KEY, api);
