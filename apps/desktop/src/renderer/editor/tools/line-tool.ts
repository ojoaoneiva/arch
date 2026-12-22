/** Line (LI): click a start, then each click ends a line and starts the next; Esc stops. */
import { addDetailLine, equals2, type Vec2 } from "@grafita/core";
import { hintOnly, previewLine, type Tool } from "./tool.ts";

export const LINE_HINTS = { start: "hint.lineStart", next: "hint.lineNext" } as const;

export const createLineTool = (): Tool => {
  let start: Vec2 | undefined;
  return {
    start: () => hintOnly(LINE_HINTS.start),
    pointerDown: (context, point) => {
      const from = start;
      start = point;
      if (from === undefined || equals2(from, point)) return hintOnly(LINE_HINTS.next);
      return { ...hintOnly(LINE_HINTS.next), command: addDetailLine(context.levelId, from, point) };
    },
    pointerMove: (_context, point) =>
      start === undefined
        ? hintOnly(LINE_HINTS.start)
        : { hintKey: LINE_HINTS.next, preview: [previewLine(start, point)] },
  };
};
