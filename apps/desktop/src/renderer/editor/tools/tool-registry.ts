/**
 * Which interface command runs which tool (rule 4: registered, no switch). Commands without a
 * tool yet (wall, door...) show a "coming soon" hint until their milestone.
 */
import { createNorthTool, createScaleBarTool } from "./sheet-mark-tools.ts";
import {
  createArcTool,
  createCircleTool,
  createLineTool,
  createPolygonTool,
  createRectangleTool,
} from "./draw-tools.ts";
import {
  createChainDimensionTool,
  createDimensionTool,
  createHatchTool,
  createTextTool,
} from "./annotation-tools.ts";
import { createAutoDimensionTool } from "./auto-dimension.ts";
import { createCalibrateTool } from "./calibrate-tool.ts";
import { findHatchBoundary } from "./hatch-boundary.ts";
import { createExtendTool, createOffsetTool, createTrimTool } from "./edit-tools.ts";
import {
  createArrayTool,
  createCopyTool,
  createMirrorTool,
  createMoveTool,
  createScaleTool,
} from "./modify-tools.ts";
import { createPolylineTool } from "./polyline-tool.ts";
import { createSelectTool } from "./select-tool.ts";
import { createRotateTool } from "./rotate-tool.ts";
import type { ToolFactory } from "./tool.ts";
import {
  createCommentTool,
  createGridAxisTool,
  createLevelMarkTool,
  createRegionTool,
} from "./marker-tools.ts";

export const DEFAULT_TOOL = "select";

export const TOOLS: ReadonlyMap<string, ToolFactory> = new Map([
  ["select", createSelectTool],
  ["line", createLineTool],
  ["polyline", createPolylineTool],
  ["rectangle", createRectangleTool],
  ["circle", createCircleTool],
  ["arc", createArcTool],
  ["polygon", createPolygonTool],
  ["move", createMoveTool],
  ["copy", createCopyTool],
  ["rotate", createRotateTool],
  ["scale", createScaleTool],
  ["mirror", createMirrorTool],
  ["array", createArrayTool],
  ["offset", createOffsetTool],
  ["trim", createTrimTool],
  ["extend", createExtendTool],
  ["calibrate", createCalibrateTool],
  ["text", createTextTool],
  ["dimensionLinear", createDimensionTool],
  ["dimensionAligned", createDimensionTool],
  ["dimensionTotal", createDimensionTool],
  ["dimensionChain", createChainDimensionTool],
  ["dimensionAuto", createAutoDimensionTool],
  ["hatch", () => createHatchTool(findHatchBoundary)],
  ["region", () => createRegionTool(findHatchBoundary)],
  ["gridAxis", createGridAxisTool],
  ["north", createNorthTool],
  ["scaleBar", createScaleBarTool],
  ["levelPlan", createLevelMarkTool],
  ["comments", createCommentTool],
]);
