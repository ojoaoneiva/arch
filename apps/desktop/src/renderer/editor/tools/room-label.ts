/**
 * The room's name in Selecionar (M5B.9): a click on the name of a selected room picks it up,
 * it follows the cursor and the next click puts it down, inside the room only; a double click
 * on the name opens the text field to rename the room. Interface state only: the change is
 * one command (rule 2).
 */
import {
  ROOM,
  setElementProps,
  vec2,
  type Command,
  type ElementId,
  type RoomProps,
  type Vec2,
} from "@grafita/core";
import { pointInRing } from "@grafita/geometry";
import { roomRegion, type DrawingPrimitive } from "@grafita/views";
import { hintOnly, PREVIEW_SOURCE, type ToolContext, type ToolStep } from "./tool.ts";

export const ROOM_LABEL_HINTS = {
  move: "hint.roomLabelMove",
  outside: "hint.roomLabelOutside",
  rename: "hint.roomRename",
} as const;

/** Two clicks on the same name this close (ms) are a double click. */
export const LABEL_DOUBLE_MS = 400;

export interface LabelGrab {
  readonly id: ElementId;
  readonly from: Vec2;
}

/** Text is about 0.6 of its height wide per character. */
const halfWidth = (p: { readonly text: string; readonly height: number }): number =>
  (p.text.length * p.height * 0.6) / 2;

/** The room whose name or area is under `point`. */
export const roomLabelAt = (context: ToolContext, point: Vec2): ElementId | undefined =>
  context.primitives.find(
    (p) =>
      p.kind === "text" &&
      context.model.elements.get(p.source)?.kind === ROOM &&
      Math.abs(point.x - p.position.x) <= Math.max(halfWidth(p), context.toleranceMm) &&
      Math.abs(point.y - p.position.y) <= Math.max(p.height, context.toleranceMm),
  )?.source;

/** The room's texts, moved with the cursor. */
export const labelPreview = (
  context: ToolContext,
  grab: LabelGrab,
  cursor: Vec2,
): DrawingPrimitive[] =>
  context.primitives.flatMap((p) =>
    p.kind === "text" && p.source === grab.id
      ? [
          {
            ...p,
            source: PREVIEW_SOURCE,
            style: "preview" as const,
            position: vec2(
              p.position.x + cursor.x - grab.from.x,
              p.position.y + cursor.y - grab.from.y,
            ),
          },
        ]
      : [],
  );

/** Puts the label down; undefined when the point is outside the room. */
export const dropLabel = (
  context: ToolContext,
  grab: LabelGrab,
  point: Vec2,
): Command | undefined => {
  const room = context.model.elements.get(grab.id);
  if (room === undefined) return undefined;
  const props = room.props as unknown as RoomProps;
  const at = props.label ?? props.seed;
  const label = vec2(at.x + point.x - grab.from.x, at.y + point.y - grab.from.y);
  const region = roomRegion(context.model, room);
  if (region !== undefined && !pointInRing(label, region)) return undefined;
  return setElementProps(grab.id, { ...room.props, label });
};

/** The rename command; undefined for an empty name or a room that is gone. */
export const renameRoom = (
  context: ToolContext,
  id: ElementId,
  value: string,
): Command | undefined => {
  const room = context.model.elements.get(id);
  const name = value.trim();
  if (room === undefined || name === "") return undefined;
  return setElementProps(id, { ...room.props, name });
};

/** The name following the cursor. */
const following = (context: ToolContext, grab: LabelGrab, point: Vec2): ToolStep => ({
  ...hintOnly(ROOM_LABEL_HINTS.move),
  preview: labelPreview(context, grab, point),
});

/** The text field, filled with the room's name. */
const renameStep = (context: ToolContext, id: ElementId): ToolStep => {
  const name = context.model.elements.get(id)?.props["name"];
  return {
    ...hintOnly(ROOM_LABEL_HINTS.rename),
    textEntry: true,
    textValue: typeof name === "string" ? name : "",
  };
};

export interface LabelMover {
  readonly down: (context: ToolContext, point: Vec2) => ToolStep | undefined;
  readonly move: (context: ToolContext, point: Vec2) => ToolStep | undefined;
  readonly text: (context: ToolContext, value: string) => ToolStep | undefined;
  readonly reset: () => void;
}

/** The label behaviour of Selecionar; `rest` is the step Selecionar shows when idle. */
export const createLabelMover = (rest: string, clock: () => number): LabelMover => {
  let grab: LabelGrab | undefined;
  let renaming: ElementId | undefined;
  let last: { readonly id: ElementId; readonly time: number; readonly at: Vec2 } | undefined;
  /** A second click on the same name, soon and in about the same place. */
  const isDouble = (context: ToolContext, id: ElementId, at: Vec2): boolean =>
    last !== undefined &&
    last.id === id &&
    clock() - last.time <= LABEL_DOUBLE_MS &&
    Math.hypot(at.x - last.at.x, at.y - last.at.y) <= context.toleranceMm * 2;
  const rename = (context: ToolContext, id: ElementId): ToolStep => {
    grab = undefined;
    last = undefined;
    renaming = id;
    return renameStep(context, id);
  };
  const putDown = (context: ToolContext, held: LabelGrab, point: Vec2): ToolStep => {
    if (isDouble(context, held.id, point)) return rename(context, held.id);
    const command = dropLabel(context, held, point);
    if (command === undefined)
      return { ...hintOnly(ROOM_LABEL_HINTS.outside), preview: labelPreview(context, held, point) };
    grab = undefined;
    return { ...hintOnly(rest), command };
  };
  return {
    down: (context, point) => {
      if (grab !== undefined) return putDown(context, grab, point);
      const id = roomLabelAt(context, point);
      if (id === undefined) {
        last = undefined;
        return undefined;
      }
      if (isDouble(context, id, point)) return rename(context, id);
      last = { id, time: clock(), at: point };
      if (!context.selection.has(id) || context.additive) return undefined;
      grab = { id, from: point };
      return following(context, grab, point);
    },
    move: (context, point) => (grab === undefined ? undefined : following(context, grab, point)),
    text: (context, value) => {
      const id = renaming;
      renaming = undefined;
      const command = id === undefined ? undefined : renameRoom(context, id, value);
      return command === undefined ? undefined : { ...hintOnly(rest), command };
    },
    reset: () => {
      grab = undefined;
      renaming = undefined;
    },
  };
};
