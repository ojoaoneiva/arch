/**
 * Ports to the outside world (doc 09 section 3). core defines them; each app implements them
 * (Electron, browser, tests). File paths never cross this boundary: the platform picks files
 * through system dialogs and only reports a display title (SEC-18).
 */
import type { ModelSnapshot } from "../model/snapshot.ts";
import type { Result } from "../result.ts";

export type PlatformErrorCode =
  | "cancelled"
  | "no-project"
  | "invalid-request"
  | "file-too-large"
  | "corrupt-file"
  | "file-too-new"
  | "not-a-project"
  | "not-found"
  | "unexpected";

export interface PlatformError {
  readonly code: PlatformErrorCode;
}

/** What the interface knows about the open project: never its path. */
export interface ProjectView {
  /** File name without folders, or null while the project was never saved. */
  readonly title: string | null;
  readonly snapshot: ModelSnapshot;
}

export interface ProjectFiles {
  /** `name` comes from the interface, already translated (e.g. "Untitled project"). */
  readonly create: (name: string) => Promise<Result<ProjectView, PlatformError>>;
  readonly open: () => Promise<Result<ProjectView, PlatformError>>;
  readonly save: (snapshot: ModelSnapshot) => Promise<Result<ProjectView, PlatformError>>;
  readonly saveAs: (snapshot: ModelSnapshot) => Promise<Result<ProjectView, PlatformError>>;
  readonly close: () => Promise<Result<null, PlatformError>>;
}

/** Until M6 every feature is available (doc 12): the only implementation always allows. */
export interface LicenseService {
  readonly isFeatureAvailable: (feature: string) => boolean;
}

/** Reports interface failures to the local, redacted log (M0-B9). Never sent anywhere. */
export interface Diagnostics {
  readonly reportError: (where: string, message: string) => void;
}

export interface PlatformServices {
  readonly project: ProjectFiles;
  readonly diagnostics: Diagnostics;
  readonly license: LicenseService;
}

export const alwaysAllowedLicense: LicenseService = { isFeatureAvailable: () => true };
