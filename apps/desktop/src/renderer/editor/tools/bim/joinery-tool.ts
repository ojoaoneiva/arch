/**
 * Joinery (M4.1): places a library preset like a piece of furniture. The first click is the
 * back left corner of the run (snap it to the wall), the second points where its front faces.
 */
import {
  addElement,
  newElementId,
  JOINERY,
  type Element,
  type ElementId,
  type Vec2,
} from "@grafita/core";
import { joineryPlan, joineryPreset } from "@grafita/views";
import { hintOnly, PREVIEW_SOURCE, type Tool, type ToolContext, type ToolStep } from "../tool.ts";

export const JOINERY_HINTS = {
  place: "hint.joineryPlace",
  turn: "hint.joineryTurn",
} as const;

type Translate = (key: string) => string;

const runAt = (
  context: ToolContext,
  at: { readonly position: Vec2; readonly facing: Vec2 | undefined; readonly id: ElementId },
  translate: Translate,
): Element | undefined => {
  const preset = joineryPreset(context.defaults.joinery);
  if (preset === undefined) return undefined;
  const { position, facing } = at;
  const rotation =
    facing === undefined
      ? 0
      : Math.atan2(facing.y - position.y, facing.x - position.x) - Math.PI / 2;
  return {
    id: at.id,
    kind: JOINERY,
    levelId: context.levelId,
    props: {
      ...preset.shape,
      name: translate(`joinery.preset.${preset.id}`),
      position,
      rotation: Math.atan2(Math.sin(rotation), Math.cos(rotation)),
      mirrored: false,
    },
  };
};

export const createJoineryTool = (translate: Translate): Tool => {
  let position: Vec2 | undefined;
  const waiting = (): ToolStep => ({
    ...hintOnly(position === undefined ? JOINERY_HINTS.place : JOINERY_HINTS.turn),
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
      const run = runAt(context, { position, facing: point, id: newElementId() }, translate);
      position = undefined;
      return run === undefined ? waiting() : { ...waiting(), command: addElement(run) };
    },
    pointerMove: (context, cursor) => {
      const at =
        position === undefined
          ? { position: cursor, facing: undefined, id: PREVIEW_SOURCE }
          : { position, facing: cursor, id: PREVIEW_SOURCE };
      const run = runAt(context, at, translate);
      const preview =
        run === undefined
          ? []
          : joineryPlan
              .draw(run, { model: context.model, drawPart: () => [] })
              .filter((p) => p.kind !== "fill");
      return { ...waiting(), preview };
    },
    finish: () => {
      position = undefined;
      return waiting();
    },
  };
};
