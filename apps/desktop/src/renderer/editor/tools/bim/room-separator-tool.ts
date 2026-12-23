/**
 * Separador de ambientes (M5B.9): two clicks, wall face to wall face, split one space into two
 * rooms with a line that has no thickness. The line hides once drawn; the "Linhas ocultas"
 * toggle shows it again to pick or edit.
 */
import { addPlanElement, ROOM_SEPARATOR, type Vec2 } from "@grafita/core";
import { createPointsTool } from "../points-tool.ts";
import { previewLine, type Tool } from "../tool.ts";

export const SEPARATOR_HINTS = {
  start: "hint.separatorStart",
  end: "hint.separatorEnd",
} as const;

export const createRoomSeparatorTool = (): Tool =>
  createPointsTool({
    hints: [SEPARATOR_HINTS.start, SEPARATOR_HINTS.end],
    preview: (_c, [a], cursor) => [{ ...previewLine(a as Vec2, cursor), style: "guide" }],
    commit: (c, [start, end]) => ({
      command: addPlanElement(c.levelId, ROOM_SEPARATOR, { start, end }),
    }),
  });
