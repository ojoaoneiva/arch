/**
 * Plan markers of the V1 (M5.2, M5.10):
 * - grid axis (eixo): a line from `a` to `b` with its label in a bubble at both ends;
 * - level mark (cota de nível): a symbol at `position` and a level in millimetres above project
 *   zero, printed in metres ("+2,92");
 * - comment: a note pinned to the plan. Comments are working notes: never drawn in saved views,
 *   sheets or PDFs, and left out of the clean copy; `hidden` takes one off the plan.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine } from "../transform2.ts";
import type { Vec2 } from "../vector.ts";
import { pointSchema } from "./plan-geometry.ts";
import { plainText } from "../views/view-schemas.ts";

export const GRID_AXIS = "grid-axis";
export const LEVEL_MARK = "level-mark";
export const COMMENT = "comment";
export const COMMENT_MAX = 500;

export interface GridAxisProps {
  readonly a: Vec2;
  readonly b: Vec2;
  readonly label: string;
  /**
   * When set, the line is drawn only this far in from each end, the design standard's "only
   * outside the plan" (M5C.12); the whole line when absent.
   */
  readonly stub?: number | undefined;
}

export interface LevelMarkProps {
  readonly position: Vec2;
  readonly level: number;
}

export interface CommentProps {
  readonly position: Vec2;
  readonly text: string;
  readonly hidden: boolean;
}

export const gridAxisSchema = z.object({
  a: pointSchema,
  b: pointSchema,
  label: plainText(8),
  stub: z.number().positive().max(1_000_000).optional(),
});
export const levelMarkSchema = z.object({
  position: pointSchema,
  level: z.number().min(-1_000_000).max(1_000_000),
});
export const commentSchema = z.object({
  position: pointSchema,
  text: plainText(COMMENT_MAX).pipe(z.string().min(1)),
  hidden: z.boolean(),
});

type Props = Readonly<Record<string, unknown>>;

const movePoint =
  (key: string) =>
  (props: Props, m: Parameters<typeof applyAffine>[0]): Props => ({
    ...props,
    [key]: applyAffine(m, props[key] as Vec2),
  });

export const gridAxisDefinition: ElementDefinition = {
  kind: GRID_AXIS,
  schema: gridAxisSchema,
  transform: (props, m) => {
    const p = props as unknown as GridAxisProps;
    return { ...p, a: applyAffine(m, p.a), b: applyAffine(m, p.b) };
  },
};

export const levelMarkDefinition: ElementDefinition = {
  kind: LEVEL_MARK,
  schema: levelMarkSchema,
  transform: movePoint("position"),
};

export const commentDefinition: ElementDefinition = {
  kind: COMMENT,
  schema: commentSchema,
  transform: movePoint("position"),
};
