/**
 * The illustrated figures of the plants (M10.26, ADR-074), drawn once from the author's own
 * models by `pnpm content figures`: each variant from above, from the side and at 35°, as
 * patches of a few numbered tones. No colour is kept, so one drawing serves every style.
 */
import { z } from "zod";
import data from "./plant-figures.json" with { type: "json" };

export type FigureAngle = "top" | "side" | "iso";
export type FigureFamily = "leaf" | "bark" | "flower";

/** Patches of one tone: 0 the darkest (the whole silhouette) to 3 the lightest. */
export interface FigureBand {
  readonly family: FigureFamily;
  readonly step: 0 | 1 | 2 | 3;
  /** Each shape is its outline and its holes, as flat x, y lists in units of the figure. */
  readonly shapes: readonly (readonly (readonly number[])[])[];
}

export interface PlantFigure {
  /** Millimetres of one unit. The origin is the plant's base; y grows up (or north, on plan). */
  readonly unit: number;
  /** From the back to the front. */
  readonly bands: readonly FigureBand[];
}

const figure = z
  .object({
    unit: z.number().positive(),
    bands: z.array(
      z.tuple([
        z.enum(["leaf", "bark", "flower"]),
        z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
        z.array(z.array(z.array(z.number().int()).min(6)).min(1)),
      ]),
    ),
  })
  .transform(({ unit, bands }): PlantFigure => ({
    unit,
    bands: bands.map(([family, step, shapes]) => ({ family, step, shapes })),
  }));

const schema = z.record(z.string(), z.array(z.object({ top: figure, side: figure, iso: figure })));

let read: z.infer<typeof schema> | undefined;

const figures = (): z.infer<typeof schema> => {
  read ??= schema.parse(data);
  return read;
};

/** A plant's drawing, or undefined for a model without one. */
export const plantFigure = (
  model: string,
  variant: number,
  angle: FigureAngle,
): PlantFigure | undefined => {
  const variants = figures()[model];
  return variants?.[Math.min(variant, variants.length - 1)]?.[angle];
};
