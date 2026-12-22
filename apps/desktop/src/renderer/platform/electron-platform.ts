/** PlatformServices backed by the preload API (desktop app). */
import { alwaysAllowedLicense, type PlatformServices } from "@grafita/core";
import { API_KEY, type GrafitaApi } from "../../contract/ipc-contract.ts";

export const electronPlatform = (): PlatformServices | undefined => {
  const api = (globalThis as Record<string, unknown>)[API_KEY] as GrafitaApi | undefined;
  return api === undefined
    ? undefined
    : {
        project: api.project,
        exchange: api.exchange,
        history: api.history,
        diagnostics: api.diagnostics,
        license: alwaysAllowedLicense,
      };
};
