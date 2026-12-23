/**
 * Door (DR) and window (WN), M2.3 and doc 08: the first click on a wall fixes where the opening
 * goes (its centre, kept inside the wall); the second click, on one side of the wall, says
 * where the leaves open and, before or after the centre, which jamb carries the hinge.
 */
import {
  addElement,
  DEFAULT_DOOR,
  DEFAULT_WALL_OPENING,
  DEFAULT_WINDOW,
  DOOR,
  WINDOW,
  newElementId,
  type Element,
  type ElementId,
  type Vec2,
} from "@grafita/core";
import { levelWalls, scopeAt, type DrawingPrimitive, type WallInfo } from "@grafita/views";
import {
  hintOnly,
  NO_PREVIEW,
  PREVIEW_SOURCE,
  type Tool,
  type ToolContext,
  type ToolStep,
} from "../tool.ts";

export const OPENING_HINTS = {
  place: "hint.openingPlace",
  side: "hint.openingSide",
  noWall: "hint.openingNoWall",
} as const;

interface Placement {
  readonly wall: WallInfo;
  readonly position: number;
}

const along = (wall: WallInfo, p: Vec2): number =>
  (p.x - wall.props.start.x) * wall.dir.x + (p.y - wall.props.start.y) * wall.dir.y;

const across = (wall: WallInfo, p: Vec2): number =>
  -(p.x - wall.props.start.x) * wall.dir.y + (p.y - wall.props.start.y) * wall.dir.x;

/** The wall under the cursor, and where along it an opening of `width` would sit. */
const placementAt = (context: ToolContext, p: Vec2, width: number): Placement | undefined => {
  for (const wall of levelWalls(context.model, context.levelId).values()) {
    const t = along(wall, p);
    const d = across(wall, p);
    const inside =
      t >= 0 &&
      t <= wall.length &&
      d <= wall.left + context.toleranceMm &&
      d >= -wall.right - context.toleranceMm;
    if (!inside || wall.length < width) continue;
    return { wall, position: Math.min(wall.length - width / 2, Math.max(width / 2, t)) };
  }
  return undefined;
};

type OpeningKind = "door" | "window" | "opening";

/** The next opening's props: the standard ones with what Properties set before placing. */
const defaultsOf = (context: ToolContext, kind: OpeningKind) => {
  if (kind === DOOR) return { ...DEFAULT_DOOR, ...context.defaults.door };
  if (kind === WINDOW) return { ...DEFAULT_WINDOW, ...context.defaults.window };
  return { ...DEFAULT_WALL_OPENING, ...context.defaults.placed["opening"] };
};

/** What is placed: the kind and its props before the wall, position, side and hinge. */
interface Opening {
  readonly kind: OpeningKind;
  readonly props: ReturnType<typeof defaultsOf>;
}

const openingOf = (context: ToolContext, kind: OpeningKind): Opening => ({
  kind,
  props: defaultsOf(context, kind),
});

const openingElement = (
  { kind, props: defaults }: Opening,
  placement: Placement,
  cursor: Vec2 | undefined,
  id: ElementId,
): Element => {
  const side = cursor === undefined || across(placement.wall, cursor) >= 0 ? "left" : "right";
  const hinge =
    cursor === undefined || along(placement.wall, cursor) <= placement.position ? "start" : "end";
  return {
    id,
    kind,
    levelId: placement.wall.element.levelId,
    props: {
      ...defaults,
      side,
      hinge,
      hostId: placement.wall.element.id,
      position: placement.position,
    },
  };
};
const openingPreview = (
  context: ToolContext,
  kind: OpeningKind,
  placement: Placement,
  cursor: Vec2 | undefined,
): readonly DrawingPrimitive[] =>
  context.plans
    .draw(
      openingElement(openingOf(context, kind), placement, cursor, PREVIEW_SOURCE),
      scopeAt(context.model, context.plans, 0),
    )
    .map((p) => ({ ...p, source: PREVIEW_SOURCE }));

export const createOpeningTool = (kind: OpeningKind): Tool => {
  let placed: Placement | undefined;
  const waiting = (): ToolStep =>
    hintOnly(placed === undefined ? OPENING_HINTS.place : OPENING_HINTS.side);
  return {
    start: () => {
      placed = undefined;
      return waiting();
    },
    pointerDown: (context, point) => {
      if (placed === undefined) {
        placed = placementAt(context, point, defaultsOf(context, kind).width);
        return placed === undefined ? hintOnly(OPENING_HINTS.noWall) : waiting();
      }
      const command = addElement(
        openingElement(openingOf(context, kind), placed, point, newElementId()),
      );
      placed = undefined;
      return { ...waiting(), command };
    },
    pointerMove: (context, cursor) => {
      const placement = placed ?? placementAt(context, cursor, defaultsOf(context, kind).width);
      if (placement === undefined) return { ...waiting(), preview: NO_PREVIEW };
      return {
        ...waiting(),
        preview: openingPreview(
          context,
          kind,
          placement,
          placed === undefined ? undefined : cursor,
        ),
      };
    },
    finish: () => {
      placed = undefined;
      return waiting();
    },
  };
};
