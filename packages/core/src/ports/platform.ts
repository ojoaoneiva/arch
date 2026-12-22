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

/** Formats the interface can export (M1.6, M1.8); the bytes are built in the renderer. */
export type ExportFormat = "dxf" | "pdf";

export type ImageMime = "image/png" | "image/jpeg";

/** An image picked as a base (M1.7): bytes checked for type and size, not yet decoded. */
export interface ImageFile {
  readonly mime: ImageMime;
  readonly bytes: Uint8Array;
}

/**
 * Files exchanged with other programs. Imports are hostile input: the platform reads them with
 * size limits and parses them away from the interface (SEC-21); replies are validated again.
 */
export interface ExchangeFiles {
  /** A DXF drawing parsed into plain bodies (interop's ImportedDrawing, validated there). */
  readonly importDxf: () => Promise<Result<unknown, PlatformError>>;
  readonly importImage: () => Promise<Result<ImageFile, PlatformError>>;
  readonly exportFile: (
    format: ExportFormat,
    data: string | Uint8Array,
  ) => Promise<Result<null, PlatformError>>;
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
  readonly exchange: ExchangeFiles;
  readonly diagnostics: Diagnostics;
  readonly license: LicenseService;
}

export const alwaysAllowedLicense: LicenseService = { isFeatureAvailable: () => true };
