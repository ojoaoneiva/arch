/**
 * Door (DR) and window (WN), M2.3 and doc 08: the first click on a wall fixes where the opening
 * goes (its centre, kept inside the wall); the second click, on one side of the wall, says
 * where the leaves open and, before or after the centre, which jamb carries the hinge.
 */
import {
  addElement,
  DEFAULT_DOOR,
  DEFAULT_WINDOW,
  DOOR,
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

type OpeningKind = "door" | "window";

const openingElement = (
  kind: OpeningKind,
  placement: Placement,
  cursor: Vec2 | undefined,
  id: ElementId,
): Element => {
  const defaults = kind === DOOR ? DEFAULT_DOOR : DEFAULT_WINDOW;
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
      openingElement(kind, placement, cursor, PREVIEW_SOURCE),
      scopeAt(context.model, context.plans, 0),
    )
    .map((p) => ({ ...p, source: PREVIEW_SOURCE }));

export const createOpeningTool = (kind: OpeningKind): Tool => {
  const defaults = kind === DOOR ? DEFAULT_DOOR : DEFAULT_WINDOW;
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
        placed = placementAt(context, point, defaults.width);
        return placed === undefined ? hintOnly(OPENING_HINTS.noWall) : waiting();
      }
      const command = addElement(openingElement(kind, placed, point, newElementId()));
      placed = undefined;
      return { ...waiting(), command };
    },
    pointerMove: (context, cursor) => {
      const placement = placed ?? placementAt(context, cursor, defaults.width);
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
