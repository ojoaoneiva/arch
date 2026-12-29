/**
 * Modify tools (M1.3): move (MV), copy (CO), rotate (RO), scale (SC), mirror (MM) and linear
 * array (AR). They act on the selection; with nothing selected, the first click selects the
 * element under it. Each round is one command, so one undo step whatever the count.
 *
 * Every one of them is an affine transform built from the clicked points (transform2 in core):
 * - move/copy: translation by target − base;
 * - rotate: rotate-tool.ts (M5B.11: the element's own centre, then the angle);
 * - scale: around the center, by |target − center| / |reference − center|;
 * - mirror: reflection across the line through two points (the original stays: a mirrored copy).
 */
import {
  copyElements,
  distance2,
  reflection,
  scaling,
  sub2,
  transformElements,
  translation,
  type Affine2,
  type ElementId,
  type Vec2,
} from "@grafita/core";
import {
  boundsOf,
  pickElement,
  transformedPrimitives,
  type DrawingPrimitive,
} from "@grafita/views";
import { clearanceDimensions, gapsAround } from "./bim/clearance.ts";
import { createPointsTool, type Committed } from "./points-tool.ts";
import {
  hintOnly,
  PREVIEW_SOURCE,
  previewLine,
  type Tool,
  type ToolContext,
  type ToolStep,
} from "./tool.ts";

export const MODIFY_HINTS = {
  pick: "hint.modifyPick",
  base: "hint.moveBase",
  target: "hint.moveTarget",
  center: "hint.rotateCenter",
  scaleReference: "hint.scaleReference",
  scaleTarget: "hint.scaleTarget",
  mirrorFirst: "hint.mirrorFirst",
  mirrorSecond: "hint.mirrorSecond",
  arrayBase: "hint.arrayBase",
  arraySpacing: "hint.arraySpacing",
} as const;

/** Picks the element under the first click when nothing is selected yet. */
const selectFirst =
  (nextHint: string) =>
  (context: ToolContext, point: Vec2): ToolStep | undefined => {
    if (context.selection.size > 0) return undefined;
    const id = pickElement(context.primitives, point, context.toleranceMm);
    if (id === undefined) return hintOnly(MODIFY_HINTS.pick);
    return { ...hintOnly(nextHint), selection: new Set([id]) };
  };

const ids = (context: ToolContext): ElementId[] => [...context.selection];

const preview = (context: ToolContext, m: Affine2) =>
  transformedPrimitives(context.primitives, context.selection, m, PREVIEW_SOURCE);

interface TransformSpec {
  readonly hints: readonly string[];
  readonly transform: (points: readonly Vec2[]) => Affine2 | undefined;
  readonly copy: boolean;
  readonly keep?: (points: readonly Vec2[]) => readonly Vec2[];
  /** Move and copy show the gaps from the moved box to the walls (M5B.13). */
  readonly clearances?: true;
}

/** The moved drawing, with the gaps from its box to the walls around it. */
const withClearances = (
  context: ToolContext,
  moved: readonly DrawingPrimitive[],
): readonly DrawingPrimitive[] => {
  const box = boundsOf(moved.filter((p) => p.kind !== "text"));
  return box === undefined
    ? moved
    : [...moved, ...clearanceDimensions(context, box, gapsAround(context, box, context.selection))];
};

const commitTransform = (
  context: ToolContext,
  m: Affine2 | undefined,
  copy: boolean,
): Committed => {
  if (m === undefined || context.selection.size === 0) return {};
  if (!copy) return { command: transformElements(ids(context), m) };
  const copied = copyElements(ids(context), [m]);
  return { command: copied.command };
};

const createTransformTool = (spec: TransformSpec): Tool =>
  createPointsTool({
    hints: spec.hints,
    guard: selectFirst(spec.hints[0] as string),
    preview: (context, points, cursor) => {
      const m = spec.transform([...points, cursor]);
      const guide = previewLine(points.at(-1) as Vec2, cursor);
      if (m === undefined) return [guide];
      const moved = preview(context, m);
      return [guide, ...(spec.clearances === true ? withClearances(context, moved) : moved)];
    },
    commit: (context, points) => commitTransform(context, spec.transform(points), spec.copy),
    ghost: true,
    ...(spec.keep === undefined ? {} : { keep: spec.keep }),
  });

const translate = ([base, target]: readonly Vec2[]): Affine2 | undefined =>
  target === undefined ? undefined : translation(sub2(target, base as Vec2));

const scale = ([center, reference, target]: readonly Vec2[]): Affine2 | undefined => {
  if (center === undefined || reference === undefined || target === undefined) return undefined;
  const factor = distance2(center, target) / distance2(center, reference);
  return factor > 0 && Number.isFinite(factor) ? scaling(center, factor) : undefined;
};

const mirror = ([p, q]: readonly Vec2[]): Affine2 | undefined =>
  p === undefined || q === undefined || distance2(p, q) === 0 ? undefined : reflection(p, q);

const H = MODIFY_HINTS;

export const createMoveTool = (): Tool =>
  createTransformTool({
    hints: [H.base, H.target],
    transform: translate,
    copy: false,
    clearances: true,
  });

/** Copy keeps its base point: every further click drops another copy (Esc ends). */
export const createCopyTool = (): Tool =>
  createTransformTool({
    hints: [H.base, H.target],
    transform: translate,
    copy: true,
    keep: (points) => points.slice(0, 1),
    clearances: true,
  });

export const createScaleTool = (): Tool =>
  createTransformTool({
    hints: [H.center, H.scaleReference, H.scaleTarget],
    transform: scale,
    copy: false,
  });

export const createMirrorTool = (): Tool =>
  createTransformTool({ hints: [H.mirrorFirst, H.mirrorSecond], transform: mirror, copy: true });

export const ARRAY_DEFAULT_COUNT = 3;
const ARRAY_MAX_COUNT = 1000;

const arraySteps = (delta: Vec2, count: number): Affine2[] =>
  Array.from({ length: count - 1 }, (_, i) =>
    translation({ x: delta.x * (i + 1), y: delta.y * (i + 1) }),
  );

/** Linear array: base, then the spacing of the next copy. Typing a whole number sets the count. */
export const createArrayTool = (): Tool => {
  let count = ARRAY_DEFAULT_COUNT;
  const base = createPointsTool({
    hints: [H.arrayBase, H.arraySpacing],
    guard: selectFirst(H.arrayBase),
    preview: (context, [start], cursor) =>
      arraySteps(sub2(cursor, start as Vec2), count).flatMap((m) => preview(context, m)),
    commit: (context, [start, next]) => {
      if (context.selection.size === 0) return {};
      const copied = copyElements(
        ids(context),
        arraySteps(sub2(next as Vec2, start as Vec2), count),
      );
      return { command: copied.command };
    },
    ghost: true,
  });
  return {
    ...base,
    typed: (context, value) => {
      if (base.pointCount() > 0 || !Number.isInteger(value) || value < 2 || value > ARRAY_MAX_COUNT)
        return undefined;
      count = value;
      return base.start(context);
    },
  };
};
