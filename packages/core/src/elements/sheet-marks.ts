/**
 * Marks of a drawing's legend (M5B.8, design "Planta baixa · padrão de desenho", item 7):
 * - north arrow: a circle with a needle at `position`; the needle follows the project's north,
 *   so it is never stored twice;
 * - scale bar: a bar of true lengths (0, 0,5, 1, 2 m at 1:50) starting at `position`, so it
 *   stays right at any print scale; or, in its numeric form, the scale written out ("1:50").
 *   One element, selected whole (M5C.11, ADR-058): its scale sets its lengths and text size.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine } from "../transform2.ts";
import type { Vec2 } from "../vector.ts";
import { pointSchema } from "./plan-geometry.ts";

export const NORTH_ARROW = "north-arrow";
export const SCALE_BAR = "scale-bar";

export interface NorthArrowProps {
  readonly position: Vec2;
}

export const SCALE_BAR_FORMS = ["graphic", "numeric"] as const;
export type ScaleBarForm = (typeof SCALE_BAR_FORMS)[number];

export interface ScaleBarProps {
  readonly position: Vec2;
  /** Marks along the bar, in millimetres from its start; the last is its length. */
  readonly marks: readonly number[];
  /** Graphic when absent. */
  readonly form?: ScaleBarForm | undefined;
  /** The denominator of 1:n the bar is drawn for; 50 when absent (older projects). */
  readonly scale?: number | undefined;
}

export const DEFAULT_SCALE_MARKS: readonly number[] = [0, 500, 1000, 2000];
export const SCALE_BAR_DEFAULT_SCALE = 50;

/** The bar's marks at 1:`scale`: those of 1:50 in proportion (1:100 gives 0, 1, 2 and 4 m). */
export const scaleBarMarks = (scale: number): readonly number[] =>
  DEFAULT_SCALE_MARKS.map((m) => (m * scale) / SCALE_BAR_DEFAULT_SCALE);

const positionOnly = z.object({ position: pointSchema });
const scaleBarSchema = z.object({
  position: pointSchema,
  marks: z.array(z.number().min(0).max(1_000_000)).min(2).max(10),
  form: z.enum(SCALE_BAR_FORMS).optional(),
  scale: z.number().int().min(1).max(10_000).optional(),
});

type Props = Readonly<Record<string, unknown>>;

const move = (props: Props, m: Parameters<typeof applyAffine>[0]): Props => ({
  ...props,
  position: applyAffine(m, props["position"] as Vec2),
});

export const northArrowDefinition: ElementDefinition = {
  kind: NORTH_ARROW,
  schema: positionOnly,
  transform: move,
};

export const scaleBarDefinition: ElementDefinition = {
  kind: SCALE_BAR,
  schema: scaleBarSchema,
  transform: move,
};
