/**
 * Level marks and the ground of a section or elevation (M3.1, M5B.8 after the design's
 * reference boards, "Corte · referência principal" in M5C.14). Each level is marked at the LEFT
 * of the building, past its dimensions: the name in bold capitals, under it an open triangle
 * whose tip sits on the level's height with the elevation in metres beside it, and a dashed
 * line along the level that links the mark to the building. The ground is a thick band at the lowest
 * level, past the building on both sides: thin in a section (the cut ground line), a wide
 * grey band in an elevation. A modelled terrain is cut and seen instead, so it has no band.
 */
import { TERRAIN, type ElementId, type Model, type ViewKind } from "@grafita/core";
import type { DrawingPrimitive, TextPrimitive } from "../primitives/primitives.ts";
import { drawnBox } from "./section-annotations.ts";
import type { ViewFormat } from "./view-format.ts";

/** How far the ground runs past the building. */
const OVERHANG = 900;
/** How far the mark starts left of the building, past the two dimension chains. */
const MARK_OFFSET = 3800;
const TRIANGLE = { half: 90, height: 150 } as const;
const NAME = 200;
/** The dashed line starts past the elevation's text. */
const DASH_START = 1100;
const DASH = { on: 120, off: 80 } as const;
const GROUND = { section: 40, elevation: 250 } as const;
const TEXT = 160;

/** "+" above zero, "±" at zero; a negative value brings its own minus. */
export const signOf = (z: number): string => {
  if (z > 0) return "+";
  return z === 0 ? "±" : "";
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

const text = (
  source: ElementId,
  at: { readonly x: number; readonly y: number },
  value: string,
  height: number,
): TextPrimitive => ({
  kind: "text",
  source,
  position: at,
  text: value,
  height,
  rotation: 0,
  align: "left",
  style: "detail",
});

const levelMark = (
  source: ElementId,
  label: { readonly name: string; readonly value: string },
  x: number,
  z: number,
): DrawingPrimitive[] => {
  const top = z + TRIANGLE.height;
  const triangle = [
    { x: x + TRIANGLE.half, y: z },
    { x: x + 2 * TRIANGLE.half, y: top },
    { x, y: top },
  ];
  const sides = triangle.map((a, i): DrawingPrimitive => {
    const b = triangle[(i + 1) % 3] ?? a;
    return { kind: "line", source, a, b, style: "detail" };
  });
  return [
    ...sides,
    text(source, { x: x + 2 * TRIANGLE.half + 60, y: z + 10 }, label.value, TEXT),
    { ...text(source, { x, y: top + 60 }, label.name.toUpperCase(), NAME), bold: true },
  ];
};

export const levelMarks = (
  model: Model,
  drawn: readonly DrawingPrimitive[],
  format: ViewFormat,
): DrawingPrimitive[] => {
  const box = drawnBox(model, drawn);
  if (box === undefined) return [];
  const x = box.left - MARK_OFFSET;
  return [...model.levels.values()].flatMap((level) => {
    const source = level.id as unknown as ElementId;
    const z = level.elevation;
    const value = `${signOf(z)}${format.decimal(z / 1000, 2)}`;
    return [
      ...levelMark(source, { name: level.name, value }, x, z),
      ...dashes(source, x + DASH_START, box.left, z),
    ];
  });
};

/** The ground under the building, at the lowest level, past it on both sides. */
export const groundBand = (
  model: Model,
  drawn: readonly DrawingPrimitive[],
  kind: ViewKind,
): DrawingPrimitive[] => {
  const extent = drawnBox(model, drawn);
  const lowest = [...model.levels.values()].sort((a, b) => a.elevation - b.elevation)[0];
  const modelled = [...model.elements.values()].some((e) => e.kind === TERRAIN);
  if (extent === undefined || lowest === undefined || modelled) return [];
  const source = lowest.id as unknown as ElementId;
  const z = lowest.elevation;
  const depth = kind === "elevation" ? GROUND.elevation : GROUND.section;
  const [x0, x1] = [extent.left - OVERHANG / 2, extent.right + OVERHANG / 2];
  const ring = [
    { x: x0, y: z },
    { x: x1, y: z },
    { x: x1, y: z - depth },
    { x: x0, y: z - depth },
  ];
  return [{ kind: "fill", source, ring, tone: "ground", style: "detail" }];
};
