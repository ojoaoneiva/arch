/**
 * Reads a DXF (text) into plain element bodies (M1.6). Runs in a worker thread of the main
 * process (SEC-21); the parser output is hostile too, so every entity is read through a Zod
 * schema and non-finite numbers are refused (SEC-23). XREFs are never followed (SEC-10).
 *
 * Supported: LINE, LWPOLYLINE/POLYLINE (bulges become short chords), CIRCLE, ARC, TEXT, MTEXT
 * (formatting codes stripped) and INSERT (exploded, up to DXF_LIMITS.blockDepth deep).
 * Units: $INSUNITS gives the millimetres per unit, so a drawing in metres arrives in mm.
 */
import dxfParserModule from "dxf-parser";
import { err, ok, type Result } from "@grafita/core";
import {
  DXF_LIMITS,
  type DxfReadError,
  type ImportedBody,
  type ImportedDrawing,
} from "./dxf-types.ts";
import { entityBodies, type Placement } from "./dxf-entities.ts";

/** $INSUNITS code → millimetres per unit (AutoCAD codes; 0 = unitless, taken as mm). */
const MM_PER_UNIT: Readonly<Record<number, number>> = {
  0: 1,
  1: 25.4,
  2: 304.8,
  4: 1,
  5: 10,
  6: 1000,
  14: 100,
};

interface ParsedDxf {
  readonly header?: Record<string, unknown>;
  readonly entities?: readonly unknown[];
  readonly blocks?: Record<string, { readonly entities?: readonly unknown[] }>;
  readonly tables?: { readonly layer?: { readonly layers?: Record<string, unknown> } };
}

interface Parser {
  parseSync(text: string): unknown;
}
type ParserClass = new () => Parser;

/**
 * The package ships a UMD bundle (`main`) and ESM (`module`): depending on the resolver the
 * import is the class itself or a namespace holding it, so both shapes are accepted.
 */
const parserClass = (): ParserClass => {
  const imported: unknown = dxfParserModule;
  const named = (imported as { DxfParser?: ParserClass }).DxfParser;
  return named ?? (imported as ParserClass);
};

const parse = (text: string): ParsedDxf | undefined => {
  try {
    const parsed = new (parserClass())().parseSync(text);
    return typeof parsed === "object" && parsed !== null ? parsed : undefined;
  } catch {
    return undefined;
  }
};

const unitScaleOf = (dxf: ParsedDxf): number =>
  MM_PER_UNIT[Number(dxf.header?.["$INSUNITS"] ?? 0)] ?? 1;

const layerNames = (dxf: ParsedDxf): string[] =>
  Object.keys(dxf.tables?.layer?.layers ?? {})
    .filter((name) => name.length > 0 && name.length <= 255)
    .slice(0, DXF_LIMITS.layers);

/** DXF up to R2004 is in the drawing's code page (taken as Windows-1252); R2007+ is UTF-8. */
export const decodeDxf = (bytes: Uint8Array): string => {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
};

export const readDxf = (text: string): Result<ImportedDrawing, DxfReadError> => {
  if (text.length > DXF_LIMITS.bytes) return err({ code: "file-too-large" });
  const dxf = parse(text);
  if (dxf === undefined) return err({ code: "corrupt-file" });
  const unitScale = unitScaleOf(dxf);
  const bodies: ImportedBody[] = [];
  const skipped = new Map<string, number>();
  const placement: Placement = { scale: unitScale, rotation: 0, dx: 0, dy: 0, mirrored: false };
  const truncated = !entityBodies(dxf.entities ?? [], placement, {
    blocks: dxf.blocks ?? {},
    bodies,
    skipped,
    depth: 0,
  });
  return ok({
    layers: layerNames(dxf),
    bodies,
    skipped: Object.fromEntries(skipped),
    unitScale,
    truncated,
  });
};
