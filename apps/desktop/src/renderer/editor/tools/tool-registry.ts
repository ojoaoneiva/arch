/**
 * Which interface command runs which tool (rule 4: registered, no switch). Commands without a
 * tool yet (wall, door...) show a "coming soon" hint until their milestone.
 */
import { createLineTool } from "./line-tool.ts";
import { createMoveTool } from "./move-tool.ts";
import { createSelectTool } from "./select-tool.ts";
import type { ToolFactory } from "./tool.ts";

export const DEFAULT_TOOL = "select";

export const TOOLS: ReadonlyMap<string, ToolFactory> = new Map([
  ["select", createSelectTool],
  ["line", createLineTool],
  ["move", createMoveTool],
]);
