/**
 * Furniture (M2.10): the first click places the piece, the second points where its front faces
 * (it turns to face the cursor while waiting). The family comes from the library panel.
 */
import {
  addElement,
  newElementId,
  FURNITURE,
  type Element,
  type ElementId,
  type Vec2,
} from "@grafita/core";
import { defaultParams, furnitureFamily, furniturePlan } from "@grafita/views";
import { hintOnly, PREVIEW_SOURCE, type Tool, type ToolContext, type ToolStep } from "../tool.ts";

export const FURNITURE_HINTS = {
  place: "hint.furniturePlace",
  turn: "hint.furnitureTurn",
} as const;

const pieceAt = (
  context: ToolContext,
  position: Vec2,
  facing: Vec2 | undefined,
  id: ElementId,
): Element => {
  const family = furnitureFamily(context.defaults.family);
  const rotation =
    facing === undefined
      ? 0
      : Math.atan2(facing.y - position.y, facing.x - position.x) - Math.PI / 2;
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

export const createFurnitureTool = (): Tool => {
  let position: Vec2 | undefined;
  const waiting = (): ToolStep => ({
    ...hintOnly(position === undefined ? FURNITURE_HINTS.place : FURNITURE_HINTS.turn),
    anchor: position,
  });
  return {
    start: () => {
      position = undefined;
      return waiting();
    },
    pointerDown: (context, point) => {
      if (position === undefined) {
        position = point;
        return waiting();
      }
      const command = addElement(pieceAt(context, position, point, newElementId()));
      position = undefined;
      return { ...waiting(), command };
    },
    pointerMove: (context, cursor) => {
      const piece =
        position === undefined
          ? pieceAt(context, cursor, undefined, PREVIEW_SOURCE)
          : pieceAt(context, position, cursor, PREVIEW_SOURCE);
      const preview = furniturePlan
        .draw(piece, { model: context.model, drawPart: () => [] })
        .filter((p) => p.kind !== "fill");
      return { ...waiting(), preview };
    },
    finish: () => {
      position = undefined;
      return waiting();
    },
  };
};
