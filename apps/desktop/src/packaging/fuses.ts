/**
 * Electron Fuses for packaged builds (SEC-16). Applied to the packaged binary by the installer
 * step (M4 polish); never to the development binary, which tests drive through the inspector.
 */
import { FuseV1Options, FuseVersion, flipFuses } from "@electron/fuses";

export const FUSE_CONFIG = {
  version: FuseVersion.V1,
  [FuseV1Options.RunAsNode]: false,
  [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
  [FuseV1Options.EnableNodeCliInspectArguments]: false,
  [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
  [FuseV1Options.OnlyLoadAppFromAsar]: true,
  [FuseV1Options.EnableCookieEncryption]: true,
  [FuseV1Options.GrantFileProtocolExtraPrivileges]: false,
  [FuseV1Options.LoadBrowserProcessSpecificV8Snapshot]: false,
} as const;

export const applyFuses = (electronBinary: string): Promise<unknown> =>
  flipFuses(electronBinary, FUSE_CONFIG);
