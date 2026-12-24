/**
 * Vertical dimensions of a section (M5C.14, after "Corte · referência principal"): on both
 * sides of the building, an inner chain measures each storey (level to level, then the last
 * level to the top of the building) and an outer one the whole height. The drawing is the
 * (s, z) plane, so a dimension chain from the lowest point upwards reads as a vertical one;
 * its left normal points to -s, so a negative offset puts the chain on the building's right
 * and a positive one on its left.
 * The terrain runs far past the building, so it does not count in the building's box.
 */
import type { ElementId, Model, Vec2 } from "@grafita/core";
import { dimensionPrimitives } from "../elements/annotation-plans.ts";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { drawnBox } from "./section-annotations.ts";
import type { ViewFormat } from "./view-format.ts";

const GAP = 400;
const STEP = 600;
const TEXT = 150;
/** A storey thinner than this is not dimensioned (a level that nearly repeats another). */
const MIN_STOREY = 100;

/** The heights to measure: every level and the top of the building, low to high. */
const heightsOf = (model: Model, top: number): number[] => {
  const levels = [...model.levels.values()].map((l) => l.elevation).sort((a, b) => a - b);
  const out: number[] = [];
  for (const z of [...levels.filter((z) => z < top), top]) {
    const last = out.at(-1);
    if (last === undefined || z - last >= MIN_STOREY) out.push(z);
  }
  return out;
};

export const levelDimensions = (
  model: Model,
  drawn: readonly DrawingPrimitive[],
  format: ViewFormat,
): DrawingPrimitive[] => {
  const box = drawnBox(model, drawn);
  const first = [...model.levels.values()][0];
  if (box === undefined || first === undefined) return [];
  const source = first.id as unknown as ElementId;
  const zs = heightsOf(model, box.top);
  if (zs.length < 2) return [];
  const length = (mm: number): string => format.decimal(mm / 1000, 2);
  const side = (x: number, sign: number): DrawingPrimitive[] => {
    const points: Vec2[] = zs.map((z) => ({ x, y: z }));
    const ends = [points[0] as Vec2, points.at(-1) as Vec2];
    const chain = (at: readonly Vec2[], offset: number): DrawingPrimitive[] =>
      dimensionPrimitives(source, { points: at, offset: sign * offset, textHeight: TEXT }, length);
    return [...chain(points, STEP), ...(zs.length > 2 ? chain(ends, 2 * STEP) : [])];
  };
  return [...side(box.right + GAP, -1), ...side(box.left - GAP, 1)];
};
