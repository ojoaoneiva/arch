/**
 * Section and elevation (M3.1): two clicks on the plan give the cut line; the view looks to the
 * left of the line, from the first point to the second (the preview's tick shows that side).
 * The new view is saved in the model (rule 2) and appears in the navigator.
 *
 * Geometry note: for a line a->b with unit direction u = (ux, uy), the left normal is
 * (-uy, ux); the section sees what lies on that side, up to its depth.
 */
import { putView, type Vec2 } from "@grafita/core";
import { newLineView } from "../../bim/saved-views.ts";
import { createPointsTool } from "../points-tool.ts";
import { previewLine, type Tool } from "../tool.ts";

type Translate = (key: string, values?: Readonly<Record<string, string>>) => string;

export const SECTION_HINTS = { start: "hint.sectionStart", end: "hint.sectionEnd" } as const;

const TICK = 600;

const lookTick = (a: Vec2, b: Vec2): Vec2[] => {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const n = { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
  return [mid, { x: mid.x + n.x * TICK, y: mid.y + n.y * TICK }];
};

export const createSectionTool = (kind: "section" | "elevation", t: Translate): Tool =>
  createPointsTool({
    hints: [SECTION_HINTS.start, SECTION_HINTS.end],
    preview: (_context, [a], cursor) => {
      const start = a as Vec2;
      const [mid, tip] = lookTick(start, cursor) as [Vec2, Vec2];
      return [previewLine(start, cursor), previewLine(mid, tip)];
    },
    commit: (context, [a, b]) => {
      const start = a as Vec2;
      const end = b as Vec2;
      if (Math.hypot(end.x - start.x, end.y - start.y) < 1) return {};
      const view = newLineView(
        context.model,
        kind,
        { a: start, b: end, levelId: context.levelId },
        t,
      );
      return { command: putView(view) };
    },
  });
