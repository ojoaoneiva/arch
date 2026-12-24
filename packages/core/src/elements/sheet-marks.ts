/**
 * Marks of a drawing's legend (M5B.8, design "Planta baixa · padrão de desenho", item 7):
 * - north arrow: a circle with a needle at `position`; the needle follows the project's north,
 *   so it is never stored twice;
 * - scale bar: a bar of true lengths (0, 0,5, 1, 2 m) starting at `position`, so it stays
 *   right at any print scale.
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

export interface ScaleBarProps {
  readonly position: Vec2;
  /** Marks along the bar, in millimetres from its start; the last is its length. */
  readonly marks: readonly number[];
}

export const DEFAULT_SCALE_MARKS: readonly number[] = [0, 500, 1000, 2000];

const positionOnly = z.object({ position: pointSchema });
const scaleBarSchema = z.object({
  position: pointSchema,
  marks: z.array(z.number().min(0).max(1_000_000)).min(2).max(10),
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
