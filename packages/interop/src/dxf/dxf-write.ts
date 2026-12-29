/**
 * Writes a DXF (AutoCAD 2007 format, AC1021) with @tarikjabiri/dxf. The input is neutral
 * shapes in mm (the editor maps its drawn plan to them), so dimensions and hatches leave as the
 * lines and texts the plan shows. $INSUNITS = millimetres. SEC-06: the writer's own
 * "$LASTSAVEDBY" (its package name) is blanked; no author, path or date is written.
 */
import {
  DxfWriter,
  LWPolylineFlags,
  point2d,
  point3d,
  HatchBoundaryPaths,
  HatchPolylineBoundary,
  HatchPredefinedPatterns,
  pattern,
  TextHorizontalAlignment,
  Units,
  vertex,
} from "@tarikjabiri/dxf";

type P = { readonly x: number; readonly y: number };

export type DxfShape =
  | { readonly kind: "line"; readonly a: P; readonly b: P }
  | { readonly kind: "polyline"; readonly points: readonly P[]; readonly closed: boolean }
  | { readonly kind: "circle"; readonly center: P; readonly radius: number }
  | {
      readonly kind: "arc";
      readonly center: P;
      readonly radius: number;
      readonly startAngle: number;
      readonly sweep: number;
    }
  | {
      readonly kind: "text";
      readonly position: P;
      readonly text: string;
      readonly height: number;
      readonly rotation: number;
      /** Horizontal alignment at `position` (on the baseline); default left. */
      readonly align?: "left" | "center" | "right";
    }
  /** A solid fill; `shade` from 0 (black) to 1 (white). */
  | {
      readonly kind: "fill";
      readonly points: readonly P[];
      readonly shade: number;
      /** Openings inside the area; the PDF leaves them empty. */
      readonly holes?: readonly (readonly P[])[];
    };

export interface DxfItem {
  readonly shape: DxfShape;
  /** Layer name; undefined = layer "0". */
  readonly layer?: string | undefined;
}

const DEFAULT_LAYER = "0";
const WHITE = 7;
const deg = (radians: number): number => (radians * 180) / Math.PI;

/** DXF layer names cannot hold <>/\":;?*|=` characters. */
export const dxfLayerName = (name: string): string => {
  const clean = name
    .replace(/[<>/\\":;?*|=`]/g, "_")
    .trim()
    .slice(0, 255);
  return clean === "" ? DEFAULT_LAYER : clean;
};

/** Text without control characters or DXF line breaks. */
const dxfText = (text: string): string =>
  Array.from(text, (c) => (c.charCodeAt(0) < 32 ? " " : c)).join("");

const ALIGNMENTS = {
  left: TextHorizontalAlignment.Left,
  center: TextHorizontalAlignment.Center,
  right: TextHorizontalAlignment.Right,
} as const;

const addText = (
  dxf: DxfWriter,
  shape: Extract<DxfShape, { kind: "text" }>,
  layerName: string,
): void => {
  const at = point3d(shape.position.x, shape.position.y);
  const align = shape.align ?? "left";
  // A non-left text is placed by its second alignment point (group 11).
  const placement =
    align === "left" ? {} : { horizontalAlignment: ALIGNMENTS[align], secondAlignmentPoint: at };
  dxf.addText(at, shape.height, dxfText(shape.text), {
    layerName,
    rotation: deg(shape.rotation),
    ...placement,
  });
};

/** ACI colours 250 (dark) to 255 (light) are the greys. */
const greyAci = (shade: number): number => 250 + Math.round(Math.min(1, Math.max(0, shade)) * 5);

const addFill = (
  dxf: DxfWriter,
  shape: Extract<DxfShape, { kind: "fill" }>,
  layerName: string,
): void => {
  const boundary = new HatchPolylineBoundary(shape.points.map((p) => vertex(p.x, p.y)));
  const paths = new HatchBoundaryPaths();
  paths.addPolylineBoundary(boundary);
  dxf.addHatch(paths, pattern({ name: HatchPredefinedPatterns.SOLID }), {
    layerName,
    colorNumber: greyAci(shape.shade),
  });
};

const addShape = (dxf: DxfWriter, shape: DxfShape, layerName: string): void => {
  const options = { layerName };
  switch (shape.kind) {
    case "line":
      dxf.addLine(point3d(shape.a.x, shape.a.y), point3d(shape.b.x, shape.b.y), options);
      return;
    case "polyline":
      dxf.addLWPolyline(
        shape.points.map((p) => ({ point: point2d(p.x, p.y) })),
        { ...options, flags: shape.closed ? LWPolylineFlags.Closed : LWPolylineFlags.None },
      );
      return;
    case "circle":
      dxf.addCircle(point3d(shape.center.x, shape.center.y), shape.radius, options);
      return;
    case "arc":
      dxf.addArc(
        point3d(shape.center.x, shape.center.y),
        shape.radius,
        deg(shape.startAngle),
        deg(shape.startAngle + shape.sweep),
        options,
      );
      return;
    case "text":
      addText(dxf, shape, layerName);
      return;
    case "fill":
      addFill(dxf, shape, layerName);
  }
};

export const writeDxf = (items: readonly DxfItem[]): string => {
  const dxf = new DxfWriter();
  dxf.setUnits(Units.Millimeters);
  dxf.header.setVariable("$LASTSAVEDBY", { 1: "" });
  const layers = new Set(items.map((item) => dxfLayerName(item.layer ?? DEFAULT_LAYER)));
  for (const name of layers) {
    if (name !== DEFAULT_LAYER) dxf.addLayer(name, WHITE, "Continuous");
  }
  for (const item of items) addShape(dxf, item.shape, dxfLayerName(item.layer ?? DEFAULT_LAYER));
  return dxf.stringify();
};
