/**
 * Rotate (RO), as the design draws it (M5B.11, section 7 "Girar · centro e ângulo"):
 * - a click on an element (selected or not) turns it around its own centre, the middle of
 *   its drawing; a click elsewhere, with a selection, puts the centre there;
 * - then the cursor turns it: the angle runs from the horizontal through the centre to the
 *   cursor, in 5° steps and locked to 0°, 90°, 180° and 270° within 4°;
 * - the next click confirms, or a typed number is the exact angle in degrees.
 * One command, so one undo step.
 */
import { rotation, transformElements, type ElementId, type Vec2 } from "@grafita/core";
import {
  boundsOf,
  pickElement,
  transformedPrimitives,
  type DrawingPrimitive,
} from "@grafita/views";
import {
  hintOnly,
  NO_PREVIEW,
  PREVIEW_SOURCE,
  previewLine,
  type Tool,
  type ToolContext,
  type ToolStep,
} from "./tool.ts";

export const ROTATE_HINTS = {
  pick: "hint.rotatePick",
  angle: "hint.rotateAngle",
} as const;

const STEP = (5 * Math.PI) / 180;
const LOCK = (4 * Math.PI) / 180;
const QUARTER = Math.PI / 2;
/** Length of the reference and direction lines from the centre (design: 2.2 m). */
const ARM = 2200;

/** The angle from the horizontal to the cursor, in 5° steps, locked to the quarters. */
export const rotationAngle = (center: Vec2, cursor: Vec2): number => {
  const raw = Math.atan2(cursor.y - center.y, cursor.x - center.x);
  const quarter = Math.round(raw / QUARTER) * QUARTER;
  if (Math.abs(raw - quarter) < LOCK) return quarter;
  return Math.round(raw / STEP) * STEP;
};

/** The middle of what the elements draw. */
export const drawingCenter = (
  primitives: readonly DrawingPrimitive[],
  ids: ReadonlySet<ElementId>,
): Vec2 | undefined => {
  const box = boundsOf(primitives.filter((p) => ids.has(p.source) && p.kind !== "text"));
  return box === undefined ? undefined : { x: box.x + box.w / 2, y: box.y + box.h / 2 };
};

interface Turning {
  readonly center: Vec2;
  readonly ids: ReadonlySet<ElementId>;
}

const turnPreview = (
  context: ToolContext,
  { center, ids }: Turning,
  angle: number,
): readonly DrawingPrimitive[] => {
  const direction = { x: center.x + Math.cos(angle) * ARM, y: center.y + Math.sin(angle) * ARM };
  const mark: DrawingPrimitive = {
    kind: "arc",
    source: PREVIEW_SOURCE,
    center,
    radius: ARM * 0.4,
    startAngle: Math.min(0, angle),
    sweep: Math.abs(angle),
    style: "preview",
  };
  return [
    ...transformedPrimitives(context.primitives, ids, rotation(center, angle), PREVIEW_SOURCE),
    { ...previewLine(center, { x: center.x + ARM, y: center.y }), style: "guide" },
    previewLine(center, direction),
    mark,
  ];
};

/** What the first click turns, and around which centre. */
const turningAt = (context: ToolContext, point: Vec2): Turning | undefined => {
  const hit =
    context.under === undefined
      ? pickElement(context.primitives, point, context.toleranceMm)
      : context.under.id;
  const onSelection = hit !== undefined && context.selection.has(hit);
  const ids = hit !== undefined && !onSelection ? new Set([hit]) : context.selection;
  if (ids.size === 0) return undefined;
  const center = hit === undefined ? point : drawingCenter(context.primitives, ids);
  return center === undefined ? undefined : { center, ids };
};

export const createRotateTool = (): Tool => {
  let turning: Turning | undefined;
  const waiting = (): ToolStep => ({
    ...hintOnly(turning === undefined ? ROTATE_HINTS.pick : ROTATE_HINTS.angle),
    anchor: turning?.center,
  });
  const commit = (angle: number): ToolStep => {
    const done = turning;
    turning = undefined;
    if (done === undefined) return waiting();
    return {
      ...waiting(),
      command: transformElements([...done.ids], rotation(done.center, angle)),
    };
  };
  const begin = (context: ToolContext, point: Vec2): ToolStep => {
    turning = turningAt(context, point);
    return turning === undefined
      ? hintOnly(ROTATE_HINTS.pick)
      : { ...waiting(), selection: turning.ids };
  };
  return {
    start: () => {
      turning = undefined;
      return waiting();
    },
    pointerDown: (context, point) => {
      if (turning === undefined) return begin(context, point);
      // A click on the centre itself gives no direction: wait for one.
      if (Math.hypot(point.x - turning.center.x, point.y - turning.center.y) <= context.toleranceMm)
        return waiting();
      return commit(rotationAngle(turning.center, point));
    },
    pointerMove: (context, cursor) => {
      if (turning === undefined) return { ...waiting(), preview: NO_PREVIEW };
      const { ids, center } = turning;
      const angle = rotationAngle(center, cursor);
      return {
        ...waiting(),
        preview: turnPreview(context, turning, angle),
        ghost: () => transformElements([...ids], rotation(center, angle)),
      };
    },
    typed: (_context, degrees) =>
      turning === undefined ? undefined : commit((degrees * Math.PI) / 180),
    finish: () => {
      turning = undefined;
      return waiting();
    },
  };
};
