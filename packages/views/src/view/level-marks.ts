/**
 * Level marks and the ground of a section or elevation (M3.1, M5B.8 after the design's
 * reference boards). Each level is marked at the LEFT of the drawing: a small filled triangle
 * whose tip sits on the level's height, its elevation in metres and its name above, and a
 * dashed line that links the mark to the building. The ground is a thick band at the lowest
 * level, past the building on both sides: thin in a section (the cut ground line), a wide
 * grey band in an elevation. A modelled terrain is cut and seen instead, so it has no band.
 */
import { TERRAIN, type ElementId, type Model, type ViewKind } from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { ViewFormat } from "./view-format.ts";

/** How far the mark stands left of the building, and the ground runs past it. */
const OVERHANG = 900;
const TRIANGLE = { half: 70, height: 110 } as const;
const DASH = { on: 120, off: 80 } as const;
const GROUND = { section: 40, elevation: 250 } as const;
const TEXT = 90;

/** "+" above zero, "±" at zero; a negative value brings its own minus. */
export const signOf = (z: number): string => {
  if (z > 0) return "+";
  return z === 0 ? "±" : "";
};

interface Extent {
  readonly from: number;
  readonly to: number;
}

const extentOf = (drawn: readonly DrawingPrimitive[]): Extent | undefined => {
  const xs = drawn.flatMap((p) => {
    if (p.kind === "line") return [p.a.x, p.b.x];
    return p.kind === "fill" ? p.ring.map((q) => q.x) : [];
  });
  return xs.length === 0 ? undefined : { from: Math.min(...xs), to: Math.max(...xs) };
};

/** A dashed horizontal line from x0 to x1 at height z, as explicit dashes. */
const dashes = (source: ElementId, x0: number, x1: number, z: number): DrawingPrimitive[] => {
  const out: DrawingPrimitive[] = [];
  for (let x = x0; x < x1; x += DASH.on + DASH.off) {
    const b = { x: Math.min(x + DASH.on, x1), y: z };
    out.push({ kind: "line", source, a: { x, y: z }, b, style: "dimension" });
  }
  return out;
};

const text = (source: ElementId, x: number, y: number, value: string): DrawingPrimitive => ({
  kind: "text",
  source,
  position: { x, y },
  text: value,
  height: TEXT,
  rotation: 0,
  align: "center",
  style: "detail",
});

const levelMark = (
  source: ElementId,
  label: { readonly name: string; readonly value: string },
  x: number,
  z: number,
): DrawingPrimitive[] => {
  const top = z + TRIANGLE.height;
  const right = { x: x + TRIANGLE.half, y: top };
  const left = { x: x - TRIANGLE.half, y: top };
  return [
    { kind: "fill", source, ring: [{ x, y: z }, right, left], tone: "cut", style: "detail" },
    { kind: "line", source, a: right, b: left, style: "detail" },
    { kind: "line", source, a: { x: x - 300, y: z }, b: { x: x + 300, y: z }, style: "detail" },
    text(source, x, top + 50, label.value),
    text(source, x, top + 50 + TEXT * 1.6, label.name),
  ];
};

export const levelMarks = (
  model: Model,
  drawn: readonly DrawingPrimitive[],
  format: ViewFormat,
): DrawingPrimitive[] => {
  const extent = extentOf(drawn);
  if (extent === undefined) return [];
  const x = extent.from - OVERHANG;
  return [...model.levels.values()].flatMap((level) => {
    const source = level.id as unknown as ElementId;
    const z = level.elevation;
    const value = `${signOf(z)}${format.decimal(z / 1000, 2)}`;
    return [
      ...levelMark(source, { name: level.name, value }, x, z),
      ...dashes(source, x + 300, extent.from, z),
    ];
  });
};

/** The ground under the building, at the lowest level, past it on both sides. */
export const groundBand = (
  model: Model,
  drawn: readonly DrawingPrimitive[],
  kind: ViewKind,
): DrawingPrimitive[] => {
  const extent = extentOf(drawn);
  const lowest = [...model.levels.values()].sort((a, b) => a.elevation - b.elevation)[0];
  const modelled = [...model.elements.values()].some((e) => e.kind === TERRAIN);
  if (extent === undefined || lowest === undefined || modelled) return [];
  const source = lowest.id as unknown as ElementId;
  const z = lowest.elevation;
  const depth = kind === "elevation" ? GROUND.elevation : GROUND.section;
  const [x0, x1] = [extent.from - OVERHANG / 2, extent.to + OVERHANG / 2];
  const ring = [
    { x: x0, y: z },
    { x: x1, y: z },
    { x: x1, y: z - depth },
    { x: x0, y: z - depth },
  ];
  return [{ kind: "fill", source, ring, tone: "cut", style: "detail" }];
};
