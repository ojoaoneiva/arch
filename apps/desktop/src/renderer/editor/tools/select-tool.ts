/**
 * Select (doc 08): a click picks the nearest element within tolerance; Shift adds or removes.
 * A click on empty space starts a selection window and a second click closes it, AutoCAD style:
 * dragged to the right it is a *window* (only what lies fully inside), to the left a *crossing*
 * (anything it touches). Groups are selected whole by the session.
 */
import { vec2, type ElementId, type Vec2 } from "@grafita/core";
import { pickElement, segmentsOf, type DrawingPrimitive } from "@grafita/views";
import { hintOnly, PREVIEW_SOURCE, previewPath, type Tool, type ToolContext } from "./tool.ts";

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

export const createSelectTool = (): Tool => {
  let corner: Vec2 | undefined;
  return {
    start: () => {
      corner = undefined;
      return hintOnly(SELECT_HINT);
    },
    pointerDown: (context, point) => {
      if (corner !== undefined) {
        const crossing = point.x < corner.x;
        const ids = selectInBox(context.primitives, boxOf(corner, point), crossing);
        corner = undefined;
        return { ...hintOnly(SELECT_HINT), selection: choose(context, ids) };
      }
      const id = pickElement(context.primitives, point, context.toleranceMm);
      if (id !== undefined)
        return { ...hintOnly(SELECT_HINT), selection: choose(context, new Set([id])) };
      corner = point;
      return {
        ...hintOnly(WINDOW_HINT),
        // A window of no size yet: it marks the tool busy, so Esc drops it before any move.
        preview: previewPath([point, point]),
        selection: context.additive ? context.selection : new Set(),
      };
    },
    pointerMove: (context, point) => {
      if (corner === undefined)
        return {
          ...hintOnly(SELECT_HINT),
          hover: pickElement(context.primitives, point, context.toleranceMm),
        };
      const { min, max } = boxOf(corner, point);
      const outline = previewPath([min, vec2(max.x, min.y), max, vec2(min.x, max.y)], true);
      const style = point.x < corner.x ? "guide" : "preview";
      return {
        ...hintOnly(WINDOW_HINT),
        preview: outline.map((line) => ({ ...line, source: PREVIEW_SOURCE, style })),
      };
    },
    finish: () => {
      corner = undefined;
      return hintOnly(SELECT_HINT);
    },
  };
};
