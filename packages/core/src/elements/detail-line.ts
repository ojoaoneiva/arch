/**
 * DetailLine: a straight 2D line drawn in a plan (the walking-skeleton element, M0-B8).
 * Coordinates in millimetres on the level's plan (XY). Doc 04 places detail lines in a view;
 * until views exist they belong to a level.
 */
import { z } from "zod";
import { newElementId, type ElementId, type LevelId } from "../ids.ts";
import { addElement } from "../commands/element-commands.ts";
import type { Command } from "../commands/command.ts";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine } from "../transform2.ts";
import { equals2, type Vec2 } from "../vector.ts";
import { pointSchema } from "./plan-geometry.ts";

export { COORDINATE_LIMIT_MM } from "./plan-geometry.ts";

export const DETAIL_LINE = "detail-line";

export const detailLineSchema = z
  .object({ start: pointSchema, end: pointSchema })
  .refine((line) => !equals2(line.start, line.end), { error: "zero-length line" });

export interface DetailLineProps {
  readonly start: Vec2;
  readonly end: Vec2;
}

export const detailLineDefinition: ElementDefinition = {
  kind: DETAIL_LINE,
  schema: detailLineSchema,
  transform: (props, m) => {
    const line = props as unknown as DetailLineProps;
    return { start: applyAffine(m, line.start), end: applyAffine(m, line.end) };
  },
};

export const addDetailLine = (
  levelId: LevelId,
  start: Vec2,
  end: Vec2,
  id: ElementId = newElementId(),
): Command => addElement({ id, kind: DETAIL_LINE, levelId, props: { start, end } });
