/**
 * Imports and exports for the exchange port (M1.6–M1.8). Paths come only from system dialogs
 * (SEC-18) and never reach the renderer. Imported files are hostile input (SEC-21): their size
 * is checked before reading, DXF text is parsed in a worker thread and its reply is validated
 * with the interop schema; images are only checked for signature, file size and declared
 * picture size here (the sandboxed renderer decodes them). SketchUp files are read and written
 * by OpenSKP in a worker thread too (M4.11), and its replies are validated the same way; glTF
 * binaries (M8, ADR-063) are checked by the GLB reader in a worker as well.
 */
import {
  err,
  ok,
  type ExportFormat,
  type ImageFile,
  type ImageMime,
  type MeshExport,
  type PlatformError,
  type Result,
} from "@grafita/core";
import {
  DXF_LIMITS,
  GLB_MAX_BYTES,
  glbImportSchema,
  imageSize,
  importedDrawingSchema,
  SKP_MAX_BYTES,
  skpImportSchema,
  type GlbImport,
  type ImportedDrawing,
  type SkpImport,
} from "@grafita/interop";

type Reply<T> = Promise<Result<T, PlatformError>>;

/** Largest base image accepted (M1.7). */
export const IMAGE_MAX_BYTES = 32 * 1024 * 1024;

export type ImportKind = "dxf" | "image" | "skp" | "model";

/** What the SketchUp worker is asked to do. */
export type SkpJob =
  | { readonly op: "read"; readonly bytes: Uint8Array }
  | { readonly op: "write"; readonly model: MeshExport };

export interface ExchangeDialogs {
  readonly chooseImport: (kind: ImportKind) => Promise<string | undefined>;
  readonly chooseExport: (format: ExportFormat) => Promise<string | undefined>;
}

/** File access the service needs; injected so tests run without disk or worker. */
export interface ExchangeIo {
  readonly sizeOf: (path: string) => Promise<number>;
  readonly read: (path: string) => Promise<Uint8Array>;
  readonly write: (path: string, data: string | Uint8Array) => Promise<void>;
  /** Parses DXF bytes away from the main thread; undefined when it failed or timed out. */
  readonly parseDxf: (bytes: Uint8Array) => Promise<unknown>;
  /** Runs one SketchUp job in its worker; undefined when it failed or timed out. */
  readonly runSkp: (job: SkpJob) => Promise<unknown>;
  /** Reads a glTF binary in its worker (M8); undefined when it failed or timed out. */
  readonly readGlb: (bytes: Uint8Array) => Promise<unknown>;
}

export interface ExchangeService {
  readonly importDxf: () => Reply<ImportedDrawing>;
  readonly importImage: () => Reply<ImageFile>;
  readonly importSkp: () => Reply<SkpImport>;
  readonly importModel: () => Reply<GlbImport>;
  readonly exportSkp: (model: MeshExport) => Reply<null>;
  readonly exportFile: (format: ExportFormat, data: string | Uint8Array) => Reply<null>;
}

const EXTENSIONS: Readonly<Record<ExportFormat, string>> = {
  dxf: ".dxf",
  pdf: ".pdf",
  skp: ".skp",
  csv: ".csv",
  xlsx: ".xlsx",
  png: ".png",
};

/** The worker's answer: `{ ok, value }` or `{ ok: false, error }`, or anything when broken. */
type Answer = { readonly ok?: unknown; readonly value?: unknown; readonly error?: unknown };

const answerOf = (reply: unknown): Answer =>
  typeof reply === "object" && reply !== null ? reply : {};

const skpImportOf = (reply: unknown): Result<SkpImport, PlatformError> => {
  const answer = answerOf(reply);
  if (answer.ok !== true)
    return err({ code: answer.error === "too-large" ? "file-too-large" : "corrupt-file" });
  const parsed = skpImportSchema.safeParse(answer.value);
  return parsed.success ? ok(parsed.data) : err({ code: "corrupt-file" });
};

/** The GLB worker's answer, checked again (SEC-21); a file reaching outside itself is corrupt. */
const glbImportOf = (reply: unknown): Result<GlbImport, PlatformError> => {
  const answer = answerOf(reply);
  if (answer.ok !== true)
    return err({ code: answer.error === "too-large" ? "file-too-large" : "corrupt-file" });
  const parsed = glbImportSchema.safeParse(answer.value);
  return parsed.success ? ok(parsed.data) : err({ code: "corrupt-file" });
};

const withExtension = (path: string, format: ExportFormat): string =>
  path.toLowerCase().endsWith(EXTENSIONS[format]) ? path : `${path}${EXTENSIONS[format]}`;

const startsWith = (bytes: Uint8Array, signature: readonly number[]): boolean =>
  signature.every((byte, index) => bytes[index] === byte);

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff];

export const imageMimeOf = (bytes: Uint8Array): ImageMime | undefined => {
  if (startsWith(bytes, PNG)) return "image/png";
  return startsWith(bytes, JPEG) ? "image/jpeg" : undefined;
};

/** A picture's reply: its kind, read from its header, and its bytes as base64. */
const imageOf = (bytes: Uint8Array): Result<ImageFile, PlatformError> => {
  const mime = imageMimeOf(bytes);
  if (mime === undefined) return err({ code: "corrupt-file" });
  // A header declaring a picture over the limits is refused before anything decodes it.
  if (imageSize(bytes) === undefined) return err({ code: "file-too-large" });
  return ok({ mime, data: Buffer.from(bytes).toString("base64") });
};

export const createExchangeService = (
  dialogs: ExchangeDialogs,
  io: ExchangeIo,
): ExchangeService => {
  /** Picks a file and reads it whole, refusing it beforehand when it is over `limit`. */
  const pick = async (kind: ImportKind, limit: number): Reply<Uint8Array> => {
    const path = await dialogs.chooseImport(kind);
    if (path === undefined) return err({ code: "cancelled" });
    if ((await io.sizeOf(path)) > limit) return err({ code: "file-too-large" });
    return ok(await io.read(path));
  };

  return {
    importDxf: async () => {
      const bytes = await pick("dxf", DXF_LIMITS.bytes);
      if (!bytes.ok) return bytes;
      const drawing = importedDrawingSchema.safeParse(await io.parseDxf(bytes.value));
      return drawing.success ? ok(drawing.data) : err({ code: "corrupt-file" });
    },
    importImage: async () => {
      const bytes = await pick("image", IMAGE_MAX_BYTES);
      return bytes.ok ? imageOf(bytes.value) : bytes;
    },
    importSkp: async () => {
      const bytes = await pick("skp", SKP_MAX_BYTES);
      if (!bytes.ok) return bytes;
      return skpImportOf(await io.runSkp({ op: "read", bytes: bytes.value }));
    },
    importModel: async () => {
      const bytes = await pick("model", GLB_MAX_BYTES);
      if (!bytes.ok) return bytes;
      return glbImportOf(await io.readGlb(bytes.value));
    },
    exportSkp: async (model) => {
      const path = await dialogs.chooseExport("skp");
      if (path === undefined) return err({ code: "cancelled" });
      const answer = answerOf(await io.runSkp({ op: "write", model }));
      if (answer.ok !== true || !(answer.value instanceof Uint8Array))
        return err({ code: "unexpected" });
      await io.write(withExtension(path, "skp"), answer.value);
      return ok(null);
    },
    exportFile: async (format, data) => {
      const path = await dialogs.chooseExport(format);
      if (path === undefined) return err({ code: "cancelled" });
      await io.write(withExtension(path, format), data);
      return ok(null);
    },
  };
};
