/**
 * Select (doc 08): a click picks the nearest element within tolerance; Shift adds or removes.
 * A click on empty space starts a selection window and a second click closes it, AutoCAD style:
 * dragged to the right it is a *window* (only what lies fully inside), to the left a *crossing*
 * (anything it touches). Groups are selected whole by the session. A selected room's name moves
 * and a double click renames the room (M5B.9, room-label.ts). A selected wall shows its grips and
 * temporary dimensions, and a grip stretches it (M5B.2, wall-grips.ts). A room or a floor is
 * not outlined under the cursor; one click selects it whole and two enter it (M10.4,
 * floor-editor.ts).
 */
import { vec2, type ElementId, type Vec2 } from "@grafita/core";
import { pickElement, segmentsOf, type DrawingPrimitive } from "@grafita/views";
import { createLabelMover, ROOM_LABEL_HINTS, type LabelMover } from "./room-label.ts";
import { createWallGrips, WALL_GRIP_HINTS, type WallGrips } from "./wall-grips.ts";
import { createFloorEditor, FLOOR_HINTS, isFloor, type FloorEditor } from "./floor-editor.ts";
import {
  hintOnly,
  PREVIEW_SOURCE,
  previewPath,
  type Tool,
  type ToolContext,
  type ToolStep,
} from "./tool.ts";

export const SELECT_HINT = "hint.select";
export const WINDOW_HINT = "hint.selectWindow";

interface Box {
  readonly min: Vec2;
  readonly max: Vec2;
}

const boxOf = (a: Vec2, b: Vec2): Box => ({
  min: vec2(Math.min(a.x, b.x), Math.min(a.y, b.y)),
  max: vec2(Math.max(a.x, b.x), Math.max(a.y, b.y)),
});

const inside = (box: Box, p: Vec2): boolean =>
  p.x >= box.min.x && p.x <= box.max.x && p.y >= box.min.y && p.y <= box.max.y;

/** Liang–Barsky style test: does the segment touch the box? Sampled ends plus edge crossings. */
const touches = (box: Box, a: Vec2, b: Vec2): boolean => {
  if (inside(box, a) || inside(box, b)) return true;
  let t0 = 0;
  let t1 = 1;
  const d = vec2(b.x - a.x, b.y - a.y);
  const edges: [number, number][] = [
    [-d.x, a.x - box.min.x],
    [d.x, box.max.x - a.x],
    [-d.y, a.y - box.min.y],
    [d.y, box.max.y - a.y],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return false;
    } else if (p < 0) t0 = Math.max(t0, q / p);
    else t1 = Math.min(t1, q / p);
  }
  return t0 <= t1;
};

/** Ids selected by a window (fully inside) or a crossing (touching). */
export const selectInBox = (
  primitives: readonly DrawingPrimitive[],
  box: Box,
  crossing: boolean,
): Set<ElementId> => {
  const all = new Map<ElementId, boolean>();
  for (const p of primitives) {
    const segments = segmentsOf(p);
    const points = p.kind === "text" ? [p.position] : segments.flatMap(([a, b]) => [a, b]);
    const hit = crossing
      ? segments.some(([a, b]) => touches(box, a, b)) || points.some((q) => inside(box, q))
      : points.every((q) => inside(box, q));
    all.set(
      p.source,
      crossing ? (all.get(p.source) ?? false) || hit : (all.get(p.source) ?? true) && hit,
    );
  }
  return new Set([...all].filter(([, hit]) => hit).map(([id]) => id));
};

const toggled = (selection: ReadonlySet<ElementId>, ids: Iterable<ElementId>): Set<ElementId> => {
  const next = new Set(selection);
  for (const id of ids) if (!next.delete(id)) next.add(id);
  return next;
};

const choose = (context: ToolContext, ids: ReadonlySet<ElementId>): ReadonlySet<ElementId> =>
  context.additive ? toggled(context.selection, ids) : ids;

/** The window following the cursor: solid to the right, dashed (crossing) to the left. */
const windowStep = (corner: Vec2, point: Vec2): ToolStep => {
  const { min, max } = boxOf(corner, point);
  const outline = previewPath([min, vec2(max.x, min.y), max, vec2(min.x, max.y)], true);
  const style = point.x < corner.x ? "guide" : "preview";
  return {
    ...hintOnly(WINDOW_HINT),
    preview: outline.map((line) => ({ ...line, source: PREVIEW_SOURCE, style })),
  };
};

/** The second click of a selection window. */
const closeWindow = (context: ToolContext, corner: Vec2, point: Vec2): ToolStep => {
  const ids = selectInBox(context.primitives, boxOf(corner, point), point.x < corner.x);
  return { ...hintOnly(SELECT_HINT), selection: choose(context, ids) };
};

/** Steps that hold something until the next click, or until the button is released. */
const HELD: ReadonlySet<string> = new Set([
  WINDOW_HINT,
  ROOM_LABEL_HINTS.move,
  WALL_GRIP_HINTS.stretch,
  FLOOR_HINTS.stretch,
]);

interface Parts {
  /** The first corner of an open selection window. */
  readonly corner: Vec2 | undefined;
  readonly label: LabelMover;
  readonly grips: WallGrips;
  readonly floor: FloorEditor;
}

interface Pressed {
  readonly step: ToolStep;
  /** The window corner after the press. */
  readonly corner: Vec2 | undefined;
}

/** A press: a grip or a room name first, then the window's second corner, a pick, or a new window. */
const down = (parts: Parts, context: ToolContext, point: Vec2): Pressed => {
  const moved =
    parts.corner === undefined
      ? (parts.grips.down(context, point) ??
        parts.label.down(context, point) ??
        parts.floor.down(context, point))
      : undefined;
  if (moved !== undefined) return { step: moved, corner: undefined };
  if (parts.corner !== undefined)
    return { step: closeWindow(context, parts.corner, point), corner: undefined };
  const id = pickElement(context.primitives, point, context.toleranceMm);
  if (id !== undefined)
    return {
      step: { ...hintOnly(SELECT_HINT), selection: choose(context, new Set([id])) },
      corner: undefined,
    };
  const step: ToolStep = {
    ...hintOnly(WINDOW_HINT),
    // A window of no size yet: it marks the tool busy, so Esc drops it before any move.
    preview: previewPath([point, point]),
    selection: context.additive ? context.selection : new Set(),
  };
  return { step, corner: point };
};

/** What to outline under the cursor: a floor covers everything, so it is never outlined. */
const hovered = (context: ToolContext, point: Vec2): ElementId | undefined => {
  const id = pickElement(context.primitives, point, context.toleranceMm);
  return isFloor(context, id) ? undefined : id;
};

const move = (parts: Parts, context: ToolContext, point: Vec2): ToolStep => {
  const moving = parts.label.move(context, point) ?? parts.floor.move(context, point);
  if (moving !== undefined) return moving;
  if (parts.corner === undefined)
    return {
      ...hintOnly(SELECT_HINT),
      ...parts.grips.move(context, point),
      hover: hovered(context, point),
    };
  return windowStep(parts.corner, point);
};

export const createSelectTool = (clock: () => number = () => performance.now()): Tool => {
  let parts: Parts = {
    corner: undefined,
    label: createLabelMover(SELECT_HINT, clock),
    grips: createWallGrips(),
    floor: createFloorEditor(clock),
  };
  const press = (context: ToolContext, point: Vec2): ToolStep => {
    const { step, corner } = down(parts, context, point);
    parts = { ...parts, corner };
    return step;
  };
  const reset = (): ToolStep => {
    parts = { ...parts, corner: undefined };
    parts.label.reset();
    parts.grips.reset();
    parts.floor.reset();
    return hintOnly(SELECT_HINT);
  };
  /** Where the press that took a grip, a name or a window corner happened. */
  let pressed: Vec2 | undefined;
  return {
    start: reset,
    text: (context, value) => parts.label.text(context, value) ?? hintOnly(SELECT_HINT),
    pointerDown: (context, point) => {
      const step = press(context, point);
      pressed = HELD.has(step.hintKey) ? point : undefined;
      return step;
    },
    // Dragged and released away from the press: the release is the second click.
    pointerUp: (context, point) => {
      const from = pressed;
      pressed = undefined;
      const far =
        from !== undefined && Math.hypot(point.x - from.x, point.y - from.y) > context.toleranceMm;
      return far ? press(context, point) : undefined;
    },
    pointerMove: (context, point) => move(parts, context, point),
    snaps: () => parts.grips.holding() || parts.label.holding() || parts.floor.holding(),
    finish: reset,
  };
};
