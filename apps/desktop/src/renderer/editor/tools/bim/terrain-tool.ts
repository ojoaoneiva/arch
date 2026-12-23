/**
 * Terreno (M5.1): on a level without terrain, click the lot corners and press Enter (or click
 * the first corner again). Then each click inside the lot asks for the height of that spot, in
 * metres as on a survey ("1,25" or "-0.4"); the surface and its contours follow from the spots.
 * The tool stays on, so a survey is typed point after point; Esc hands back to Selecionar.
 */
import {
  addElement,
  distance2,
  newElementId,
  setElementProps,
  TERRAIN,
  TERRAIN_DEFAULTS,
  TERRAIN_MAX_POINTS,
  type Element,
  type TerrainProps,
  type Vec2,
} from "@grafita/core";
import { pointInRing } from "@grafita/geometry";
import {
  hintOnly,
  previewLine,
  previewPath,
  type Tool,
  type ToolContext,
  type ToolStep,
} from "../tool.ts";

export const TERRAIN_HINTS = {
  start: "hint.terrainStart",
  next: "hint.terrainNext",
  spot: "hint.terrainSpot",
  height: "hint.terrainHeight",
} as const;

const terrainOf = (context: ToolContext): Element | undefined =>
  [...context.model.elements.values()].find(
    (e) => e.kind === TERRAIN && e.levelId === context.levelId,
  );

/** A height typed in metres, comma or point, to millimetres; undefined when it is not one. */
export const parseHeight = (text: string): number | undefined => {
  const trimmed = text.trim().replace(",", ".");
  if (!/^[-+]?\d+(\.\d+)?$/.test(trimmed)) return undefined;
  return Math.round(Number(trimmed) * 1000);
};

const withSpot = (terrain: Element, at: Vec2, z: number): Readonly<Record<string, unknown>> => {
  const p = terrain.props as unknown as TerrainProps;
  return { ...p, points: [...p.points, { x: at.x, y: at.y, z }] };
};

interface Survey {
  readonly corners: readonly Vec2[];
  readonly spot?: Vec2 | undefined;
}

type Next = readonly [Survey, ToolStep];

const IDLE: Survey = { corners: [] };

const waiting = (state: Survey, context: ToolContext): ToolStep => {
  if (state.spot !== undefined) return { ...hintOnly(TERRAIN_HINTS.height), textEntry: true };
  if (terrainOf(context) !== undefined) return hintOnly(TERRAIN_HINTS.spot);
  const hint = state.corners.length === 0 ? TERRAIN_HINTS.start : TERRAIN_HINTS.next;
  return { ...hintOnly(hint), anchor: state.corners.at(-1) };
};

const closeLot = (state: Survey, context: ToolContext): Next => {
  const boundary = state.corners;
  if (boundary.length < 3) return [IDLE, waiting(IDLE, context)];
  const props = { ...TERRAIN_DEFAULTS, boundary, points: [] };
  const terrain = { id: newElementId(), kind: TERRAIN, levelId: context.levelId, props };
  // The hint of the next step: the lot exists once the command is in.
  return [IDLE, { ...hintOnly(TERRAIN_HINTS.spot), command: addElement(terrain) }];
};

const click = (state: Survey, context: ToolContext, point: Vec2): Next => {
  const terrain = terrainOf(context);
  if (terrain !== undefined) {
    const p = terrain.props as unknown as TerrainProps;
    const inside = pointInRing(point, p.boundary) && p.points.length < TERRAIN_MAX_POINTS;
    const next = inside ? { ...state, spot: point } : state;
    return [next, waiting(next, context)];
  }
  const first = state.corners[0];
  const closing = first !== undefined && state.corners.length > 2;
  if (closing && distance2(first, point) <= context.toleranceMm) return closeLot(state, context);
  const next = { corners: [...state.corners, point] };
  return [next, waiting(next, context)];
};

const typedHeight = (state: Survey, context: ToolContext, value: string): Next => {
  const next = { ...state, spot: undefined };
  const terrain = terrainOf(context);
  const z = parseHeight(value);
  if (state.spot === undefined || terrain === undefined || z === undefined)
    return [next, waiting(next, context)];
  const command = setElementProps(terrain.id, withSpot(terrain, state.spot, z));
  return [next, { ...waiting(next, context), command }];
};

export const createTerrainTool = (): Tool => {
  let state = IDLE;
  const step = ([next, out]: Next): ToolStep => {
    state = next;
    return out;
  };
  return {
    repeats: true,
    start: (context) => step([IDLE, waiting(IDLE, context)]),
    pointerDown: (context, point) => step(click(state, context, point)),
    pointerMove: (context, cursor) => {
      const last = state.corners.at(-1);
      if (last === undefined) return waiting(state, context);
      const preview = [...previewPath(state.corners), previewLine(last, cursor)];
      return { ...waiting(state, context), preview };
    },
    text: (context, value) => step(typedHeight(state, context, value)),
    finish: (context) => step(closeLot({ corners: state.corners }, context)),
  };
};
