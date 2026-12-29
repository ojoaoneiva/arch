/**
 * Illustrated figures (M10.26, M10.27, ADR-074): plants and people as patches of numbered
 * tones, in millimetres from their base, seen from above, from the side or at 35°. The content
 * library keeps the plants; the people are built from their poses (people-figures.ts).
 */
import { vec2, type Vec2 } from "@grafita/core";
import { plantFigure, type FigureAngle, type FigureFamily } from "@grafita/content";
import type { PlantFamily } from "../primitives/primitives.ts";

export interface FigurePatch {
  readonly family: PlantFamily | "person";
  /** 0 the darkest to 3 the lightest. */
  readonly step: 0 | 1 | 2 | 3;
  /** Each shape is its outline followed by its holes. */
  readonly shapes: readonly (readonly (readonly Vec2[])[])[];
}

/** From the back to the front. */
export type Figure = readonly FigurePatch[];

/** Leaves of a cooler, greyer green; every other species takes the olive tones. */
const COOL: ReadonlySet<string> = new Set([
  "coconut-palm",
  "beccariophoenix",
  "areca",
  "licuala",
  "banana",
  "stachys",
  "olive",
]);

const pointsOf = (flat: readonly number[], unit: number): Vec2[] =>
  Array.from({ length: flat.length / 2 }, (_, i) =>
    vec2((flat[2 * i] ?? 0) * unit, (flat[2 * i + 1] ?? 0) * unit),
  );

const familyOf = (model: string, family: FigureFamily): PlantFamily => {
  if (family !== "leaf") return family;
  return COOL.has(model) ? "cool" : "olive";
};

const known = new Map<string, Figure | undefined>();

const readPlant = (model: string, variant: number, angle: FigureAngle): Figure | undefined => {
  const found = plantFigure(model, variant, angle);
  return found?.bands.map(({ family, step, shapes }) => ({
    family: familyOf(model, family),
    step,
    shapes: shapes.map((rings) => rings.map((ring) => pointsOf(ring, found.unit))),
  }));
};

/** The drawing of a library plant, or undefined when it has none. */
export const plantDrawing = (
  model: string,
  variant: number,
  angle: FigureAngle,
): Figure | undefined => {
  const key = `${model}:${String(variant)}:${angle}`;
  if (!known.has(key)) known.set(key, readPlant(model, variant, angle));
  return known.get(key);
};
