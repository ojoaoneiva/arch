/**
 * Norte and Escala gráfica (M5B.8): one click places the mark. The north arrow follows the
 * project's north; the scale bar measures 0, 0,5, 1 and 2 m from the click.
 */
import { addPlanElement, DEFAULT_SCALE_MARKS, NORTH_ARROW, SCALE_BAR } from "@grafita/core";
import { createPointsTool } from "./points-tool.ts";
import type { Tool } from "./tool.ts";

export const SHEET_MARK_HINTS = { north: "hint.north", scaleBar: "hint.scaleBar" } as const;

export const createNorthTool = (): Tool =>
  createPointsTool({
    hints: [SHEET_MARK_HINTS.north],
    preview: () => [],
    commit: (c, [position]) => ({
      command: addPlanElement(c.levelId, NORTH_ARROW, { position }),
    }),
  });

export const createScaleBarTool = (): Tool =>
  createPointsTool({
    hints: [SHEET_MARK_HINTS.scaleBar],
    preview: () => [],
    commit: (c, [position]) => ({
      command: addPlanElement(c.levelId, SCALE_BAR, { position, marks: DEFAULT_SCALE_MARKS }),
    }),
  });
