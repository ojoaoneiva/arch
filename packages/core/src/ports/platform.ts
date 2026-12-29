/**
 * Ports to the outside world (doc 09 section 3). core defines them; each app implements them
 * (Electron, browser, tests). File paths never cross this boundary: the platform picks files
 * through system dialogs and only reports a display title (SEC-18).
 */
import type { ImageMime } from "../model/model.ts";
import type { MeshGroup } from "../mesh/mesh-asset.ts";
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
  /** A copy to send to others, in a file the user picks: no versions, nothing unused (SEC-05). */
  readonly saveCleanCopy: (snapshot: ModelSnapshot) => Promise<Result<null, PlatformError>>;
  readonly close: () => Promise<Result<null, PlatformError>>;
}

/** A named version kept inside the project file (doc 04). */
export interface VersionView {
  readonly id: string;
  readonly name: string;
  /** ISO 8601. */
  readonly createdAt: string;
}

/** A working copy left by a crash: an opaque id, never its path (SEC-18). */
export interface RecoverableView {
  readonly id: string;
  /** File name of the project it belongs to, or null if it was never saved. */
  readonly title: string | null;
  /** ISO 8601. */
  readonly modifiedAt: string;
}

/** Named versions and crash recovery (M1.9). */
export interface ProjectHistory {
  readonly listVersions: () => Promise<Result<readonly VersionView[], PlatformError>>;
  /** Keeps `snapshot` as a version named `name`; replies with the updated list. */
  readonly createVersion: (
    name: string,
    snapshot: ModelSnapshot,
  ) => Promise<Result<readonly VersionView[], PlatformError>>;
  /** The version's model, to open in place of the current one (saved only on Save). */
  readonly restoreVersion: (id: string) => Promise<Result<ProjectView, PlatformError>>;
  /** Working copies found when the app started, before this session's own. */
  readonly listRecoverable: () => Promise<Result<readonly RecoverableView[], PlatformError>>;
  readonly recover: (id: string) => Promise<Result<ProjectView, PlatformError>>;
}

/**
 * Formats the interface can export (M1.6, M1.8, M4.11). DXF and PDF bytes are built in the
 * renderer; SketchUp files are written by the platform from a MeshExport.
 */
export type ExportFormat = "dxf" | "pdf" | "skp" | "csv" | "xlsx" | "png";

/** The model's 3D as named triangle groups, for the SketchUp export (M4.11). */
export interface MeshExport {
  readonly groups: readonly (MeshGroup & { readonly name: string })[];
}

/** An image picked as a base (M1.7): checked for type and size, not yet decoded; base64. */
export interface ImageFile {
  readonly mime: ImageMime;
  readonly data: string;
}

/**
 * Files exchanged with other programs. Imports are hostile input: the platform reads them with
 * size limits and parses them away from the interface (SEC-21); replies are validated again.
 */
export interface ExchangeFiles {
  /** A DXF drawing parsed into plain bodies (interop's ImportedDrawing, validated there). */
  readonly importDxf: () => Promise<Result<unknown, PlatformError>>;
  readonly importImage: () => Promise<Result<ImageFile, PlatformError>>;
  /** A SketchUp model as triangle groups (interop's SkpImport, validated there). */
  readonly importSkp: () => Promise<Result<unknown, PlatformError>>;
  /** A glTF binary with its footprint and height (interop's GlbImport, validated there; M8). */
  readonly importModel: () => Promise<Result<unknown, PlatformError>>;
  readonly exportSkp: (model: MeshExport) => Promise<Result<null, PlatformError>>;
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
  readonly history: ProjectHistory;
  readonly diagnostics: Diagnostics;
  readonly license: LicenseService;
}

export const alwaysAllowedLicense: LicenseService = { isFeatureAvailable: () => true };
