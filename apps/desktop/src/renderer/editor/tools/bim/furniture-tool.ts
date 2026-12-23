/**
 * Furniture (M2.10): the first click places the piece, the second points where its front faces
 * (it turns to face the cursor while waiting, in quarter turns). The family comes from the
 * library panel.
 *
 * As in the design (M5B.13, "Inserir mobiliário"): while it follows the cursor, red dimensions
 * give the gap to each wall around it and a side close to a wall is pulled against it; Space
 * turns it a quarter before placing.
 */
import {
  addElement,
  newElementId,
  FURNITURE,
  type Element,
  type ElementId,
  type Vec2,
} from "@grafita/core";
import {
  boundsOf,
  defaultParams,
  furnitureFamily,
  furniturePlan,
  type DrawingPrimitive,
} from "@grafita/views";
import { clearanceDimensions, gapsAround, pullOnto } from "./clearance.ts";
import { hintOnly, PREVIEW_SOURCE, type Tool, type ToolContext, type ToolStep } from "../tool.ts";

export const FURNITURE_HINTS = {
  place: "hint.furniturePlace",
  turn: "hint.furnitureTurn",
} as const;

const QUARTER = Math.PI / 2;

/** Facing the cursor, in quarter turns; `turns` quarters when there is no cursor yet. */
const rotationOf = (position: Vec2, facing: Vec2 | undefined, turns: number): number => {
  if (facing === undefined || Math.hypot(facing.x - position.x, facing.y - position.y) < 200)
    return turns * QUARTER;
  const free = Math.atan2(facing.y - position.y, facing.x - position.x) - QUARTER;
  return Math.round(free / QUARTER) * QUARTER;
};

const pieceAt = (
  context: ToolContext,
  position: Vec2,
  rotation: number,
  id: ElementId,
): Element => {
  const family = furnitureFamily(context.defaults.family);
  return {
    id,
    kind: FURNITURE,
    levelId: context.levelId,
    props: {
      family: context.defaults.family,
      params: family === undefined ? {} : defaultParams(family),
      position,
      rotation: Math.atan2(Math.sin(rotation), Math.cos(rotation)),
      mirrored: false,
      elevation: 0,
    },
  };
};

const drawn = (context: ToolContext, piece: Element): DrawingPrimitive[] =>
  furniturePlan
    .draw(piece, { model: context.model, drawPart: () => [] })
    .filter((p) => p.kind !== "fill");

/** The piece at the cursor, pulled against a wall within reach, with its clearances. */
const following = (context: ToolContext, cursor: Vec2, rotation: number) => {
  const first = drawn(context, pieceAt(context, cursor, rotation, PREVIEW_SOURCE));
  const box = boundsOf(first);
  if (box === undefined) return { position: cursor, preview: first };
  const shift = pullOnto(gapsAround(context, box));
  const position = { x: cursor.x + shift.x, y: cursor.y + shift.y };
  const moved = { ...box, x: box.x + shift.x, y: box.y + shift.y };
  const piece = drawn(context, pieceAt(context, position, rotation, PREVIEW_SOURCE));
  return {
    position,
    preview: [...piece, ...clearanceDimensions(context, moved, gapsAround(context, moved))],
  };
};

export const createFurnitureTool = (): Tool => {
  let position: Vec2 | undefined;
  let pulled: Vec2 | undefined;
  let cursorAt: Vec2 | undefined;
  let turns = 0;
  const waiting = (): ToolStep => ({
    ...hintOnly(position === undefined ? FURNITURE_HINTS.place : FURNITURE_HINTS.turn),
    anchor: position,
  });
  const move = (context: ToolContext, cursor: Vec2): ToolStep => {
    cursorAt = cursor;
    if (position !== undefined) {
      const piece = pieceAt(context, position, rotationOf(position, cursor, turns), PREVIEW_SOURCE);
      return { ...waiting(), preview: drawn(context, piece) };
    }
    const placed = following(context, cursor, turns * QUARTER);
    pulled = placed.position;
    return { ...waiting(), preview: placed.preview };
  };
  return {
    start: () => {
      position = undefined;
      return waiting();
    },
    pointerDown: (context, point) => {
      if (position === undefined) {
        position = pulled ?? point;
        return waiting();
      }
      const rotation = rotationOf(position, point, turns);
      const command = addElement(pieceAt(context, position, rotation, newElementId()));
      position = undefined;
      pulled = undefined;
      return { ...waiting(), command };
    },
    pointerMove: move,
    flip: (context) => {
      if (position !== undefined || cursorAt === undefined) return undefined;
      turns = (turns + 1) % 4;
      return move(context, cursorAt);
    },
    finish: () => {
      position = undefined;
      pulled = undefined;
      return waiting();
    },
  };
};
