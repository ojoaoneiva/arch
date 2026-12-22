/**
 * DetailLine: a straight 2D line drawn in a plan (the walking-skeleton element, M0-B8).
 * Coordinates in millimetres on the level's plan (XY). Doc 04 places detail lines in a view;
 * until views exist (M1.1) they belong to a level.
 */
import { z } from "zod";
import { newElementId, type ElementId, type LevelId } from "../ids.ts";
import { addElement } from "../commands/element-commands.ts";
import type { Command } from "../commands/command.ts";
import type { ElementDefinition } from "../registry/registry.ts";
import { add2, equals2, type Vec2 } from "../vector.ts";

export const DETAIL_LINE = "detail-line";

/** Drawings stay within ±10 km of the project origin: beyond that float precision degrades. */
export const COORDINATE_LIMIT_MM = 10_000_000;

const coordinate = z.number().min(-COORDINATE_LIMIT_MM).max(COORDINATE_LIMIT_MM);
const point = z.object({ x: coordinate, y: coordinate });

export const detailLineSchema = z
  .object({ start: point, end: point })
  .refine((line) => !equals2(line.start, line.end), { error: "zero-length line" });

export interface DetailLineProps {
  readonly start: Vec2;
  readonly end: Vec2;
}

export const detailLineDefinition: ElementDefinition = {
  kind: DETAIL_LINE,
  schema: detailLineSchema,
  translate: (props, delta) => {
    const line = props as unknown as DetailLineProps;
    return { start: add2(line.start, delta), end: add2(line.end, delta) };
  },
};

export const addDetailLine = (
  levelId: LevelId,
  start: Vec2,
  end: Vec2,
  id: ElementId = newElementId(),
): Command => addElement({ id, kind: DETAIL_LINE, levelId, props: { start, end } });
