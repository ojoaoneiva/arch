/**
 * Entering a floor in Selecionar (M10.4): a double click on a room or a floor enters it, Esc or
 * a click outside leaves it. Inside a floor its corners are grips: a click takes one, the next
 * puts it down. Inside a room (whose outline follows the walls and is not stored) a click sets
 * where the tiles start. Interface state only: each change is one command (rule 2).
 */
import {
  FLOOR,
  ROOM,
  setElementProps,
  type Command,
  type Element,
  type ElementId,
  type RoomProps,
  type SurfaceProps,
  type Vec2,
} from "@grafita/core";
import { pointInRing } from "@grafita/geometry";
import { isWetArea, pickElement, roomRegion, type DrawingPrimitive } from "@grafita/views";
import { PREVIEW_SOURCE, previewPath, type ToolContext, type ToolStep } from "./tool.ts";
import { createDoubleClick } from "./double-click.ts";

export const FLOOR_HINTS = {
  floor: "hint.floorEntered",
  room: "hint.roomEntered",
  stretch: "hint.floorStretch",
} as const;

const KINDS: ReadonlySet<string> = new Set([ROOM, FLOOR]);

export const isFloor = (context: ToolContext, id: ElementId | undefined): boolean =>
  id !== undefined && KINDS.has(context.model.elements.get(id)?.kind ?? "");

const outlineOf = (context: ToolContext, element: Element): readonly Vec2[] =>
  element.kind === ROOM
    ? (roomRegion(context.model, element) ?? [])
    : (element.props as unknown as SurfaceProps).boundary;

const grip = (center: Vec2, radius: number): DrawingPrimitive => ({
  kind: "arc",
  source: PREVIEW_SOURCE,
  center,
  radius,
  startAngle: 0,
  sweep: 2 * Math.PI,
  style: "preview",
});

/** The entered element's outline and, on a floor, a grip at each corner. */
const marks = (context: ToolContext, element: Element, ring: readonly Vec2[]): ToolStep => ({
  hintKey: element.kind === ROOM ? FLOOR_HINTS.room : FLOOR_HINTS.floor,
  preview: [
    ...previewPath(ring, true),
    ...(element.kind === ROOM ? [] : ring.map((p) => grip(p, context.toleranceMm * 0.6))),
  ],
});

export interface FloorEditor {
  readonly down: (context: ToolContext, point: Vec2) => ToolStep | undefined;
  readonly move: (context: ToolContext, point: Vec2) => ToolStep | undefined;
  readonly reset: () => void;
  /** A corner was taken and not put down yet. */
  readonly holding: () => boolean;
}

const near = (a: Vec2, b: Vec2, r: number): boolean => Math.hypot(a.x - b.x, a.y - b.y) <= r;

/** The corner of an entered floor moved to `point`. */
const withCorner = (element: Element, corner: number, point: Vec2): Command => {
  const { boundary } = element.props as unknown as SurfaceProps;
  return setElementProps(element.id, { ...element.props, boundary: boundary.with(corner, point) });
};

const picked = (context: ToolContext, point: Vec2): ElementId | undefined =>
  pickElement(context.primitives, point, context.toleranceMm);

/** Outside the entered element, or on something that stands on it: the click leaves it. */
const leaves = (context: ToolContext, element: Element, point: Vec2): boolean =>
  !pointInRing(point, outlineOf(context, element)) || !isFloor(context, picked(context, point));

/** Which corner a click takes; a room has none (its outline follows the walls). */
const cornerAt = (context: ToolContext, element: Element, point: Vec2): number =>
  element.kind === ROOM
    ? -1
    : outlineOf(context, element).findIndex((p) => near(p, point, context.toleranceMm));

/** A click inside an entered wet room: its tiles start there. */
const tileStart = (element: Element, point: Vec2): { readonly command?: Command } =>
  element.kind === ROOM && isWetArea(element.props as unknown as RoomProps)
    ? { command: setElementProps(element.id, { ...element.props, patternOrigin: point }) }
    : {};

interface Entered {
  readonly id: ElementId;
  /** The corner taken and not put down yet. */
  readonly corner?: number | undefined;
}

interface Edited {
  readonly step: ToolStep | undefined;
  readonly entered: Entered | undefined;
}

/** A click with an element entered: a corner down or up, the start of the tiles, or out. */
const edit = (context: ToolContext, entered: Entered, element: Element, point: Vec2): Edited => {
  const free = { id: entered.id };
  const shown = marks(context, element, outlineOf(context, element));
  if (entered.corner !== undefined) {
    const command = withCorner(element, entered.corner, point);
    return { step: { ...shown, preview: [], command }, entered: free };
  }
  const corner = cornerAt(context, element, point);
  if (corner >= 0) {
    const step = { ...shown, hintKey: FLOOR_HINTS.stretch, anchor: point };
    return { step, entered: { ...free, corner } };
  }
  if (leaves(context, element, point)) return { step: undefined, entered: undefined };
  return { step: { ...shown, ...tileStart(element, point) }, entered: free };
};

/** The marks of the entered element, its taken corner following the cursor. */
const follow = (context: ToolContext, entered: Entered, element: Element, at: Vec2): ToolStep => {
  const ring = outlineOf(context, element);
  if (entered.corner === undefined) return marks(context, element, ring);
  return {
    ...marks(context, element, ring.with(entered.corner, at)),
    hintKey: FLOOR_HINTS.stretch,
    anchor: ring.at(entered.corner - 1),
  };
};

export const createFloorEditor = (clock: () => number): FloorEditor => {
  let entered: Entered | undefined;
  const double = createDoubleClick(clock);
  /** The entered element, unless it was deleted meanwhile (undo). */
  const inside = (context: ToolContext): Element | undefined =>
    entered === undefined ? undefined : context.model.elements.get(entered.id);
  const enter = (context: ToolContext, point: Vec2): ToolStep | undefined => {
    const id = context.additive ? undefined : picked(context, point);
    const hit = isFloor(context, id) ? id : undefined;
    const again = double.press(hit, point, context.toleranceMm * 2);
    const floor = hit === undefined ? undefined : context.model.elements.get(hit);
    if (!again || floor === undefined) return undefined;
    entered = { id: floor.id };
    const shown = marks(context, floor, outlineOf(context, floor));
    return { ...shown, selection: new Set([floor.id]) };
  };
  return {
    down: (context, point) => {
      const element = inside(context);
      if (element === undefined || entered === undefined) return enter(context, point);
      const next = edit(context, entered, element, point);
      entered = next.entered;
      return next.step;
    },
    move: (context, point) => {
      const element = inside(context);
      if (element === undefined || entered === undefined) return undefined;
      return follow(context, entered, element, point);
    },
    reset: () => {
      entered = undefined;
      double.reset();
    },
    holding: () => entered?.corner !== undefined,
  };
};
