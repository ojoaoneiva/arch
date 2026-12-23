/**
 * Associative tags of the base plan (M3.4, board E01): door and window codes with their sizes,
 * and finished floor levels. Nothing is stored: codes are numbered from the openings' sizes
 * every time, so a tag always tells what the model holds.
 *
 * Numbering: openings of the same kind and size share a code (P1, P2… J1, J2…), smallest first.
 */
import {
  DOOR,
  WINDOW,
  type DoorProps,
  type Element,
  type ElementId,
  type LevelId,
  type Model,
  type RoomProps,
  type Vec2,
  type WindowProps,
} from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { levelWalls, wallPoint } from "../bim/wall-model.ts";
import type { ViewFormat } from "./view-format.ts";

export interface OpeningTag {
  readonly code: string;
  readonly size: string;
}

const TAG_HEIGHT = 75;
const SIZE_HEIGHT = 55;
const TAG_GAP = 330;

const sizeKey = (e: Element): string => {
  const p = e.props as unknown as WindowProps;
  return [p.width, p.height, e.kind === WINDOW ? p.sill : 0].map((n) => String(n)).join("x");
};

/** Codes of every door and window of the level. */
export const openingTags = (
  model: Model,
  levelId: LevelId,
  format: ViewFormat,
): ReadonlyMap<ElementId, OpeningTag> => {
  const tags = new Map<ElementId, OpeningTag>();
  for (const [kind, prefix] of [
    [DOOR, "P"],
    [WINDOW, "J"],
  ] as const) {
    const openings = [...model.elements.values()].filter(
      (e) => e.levelId === levelId && e.kind === kind,
    );
    const sizes = [...new Set(openings.map(sizeKey))].sort(
      (a, b) => Number.parseFloat(a) - Number.parseFloat(b),
    );
    for (const opening of openings) {
      const p = opening.props as unknown as WindowProps & DoorProps;
      const code = `${prefix}${String(sizes.indexOf(sizeKey(opening)) + 1)}`;
      const size =
        kind === DOOR
          ? `${format.decimal(p.width / 10, 0)}×${format.decimal(p.height / 10, 0)}`
          : `${format.decimal(p.width / 1000, 2)}×${format.decimal(p.height / 1000, 2)}/${format.decimal(p.sill / 1000, 2)}`;
      tags.set(opening.id, { code, size });
    }
  }
  return tags;
};

const text = (source: ElementId, at: Vec2, value: string, height: number): DrawingPrimitive => ({
  kind: "text",
  source,
  position: at,
  text: value,
  height,
  rotation: 0,
  align: "center",
  style: "note",
});

/** Each opening's code and size, on the side its leaves do not open to. */
export const openingTagPrimitives = (
  model: Model,
  levelId: LevelId,
  format: ViewFormat,
): DrawingPrimitive[] => {
  const walls = levelWalls(model, levelId);
  const out: DrawingPrimitive[] = [];
  for (const [id, tag] of openingTags(model, levelId, format)) {
    const opening = model.elements.get(id);
    const info = walls.get(String(opening?.props["hostId"]) as ElementId);
    if (opening === undefined || info === undefined) continue;
    const p = opening.props as unknown as DoorProps;
    const side = p.side === "left" ? -1 : 1;
    const face = side > 0 ? info.left : info.right;
    const at = wallPoint(info, p.position, side * (face + TAG_GAP));
    out.push(
      text(id, { x: at.x, y: at.y + 10 }, tag.code, TAG_HEIGHT),
      text(id, { x: at.x, y: at.y - SIZE_HEIGHT * 1.6 }, tag.size, SIZE_HEIGHT),
    );
  }
  return out;
};

const LEVEL_R = 55;

/** The finished floor level of a room: the level mark and its value in metres. */
export const floorLevelPrimitives = (room: Element, format: ViewFormat): DrawingPrimitive[] => {
  const p = room.props as unknown as RoomProps;
  if (p.floorLevel === undefined) return [];
  const c = { x: p.seed.x - 260, y: p.seed.y - 330 };
  const quarter = (from: number): { x: number; y: number }[] => [
    c,
    ...Array.from({ length: 5 }, (_, i) => {
      const t = from + (Math.PI / 2) * (i / 4);
      return { x: c.x + LEVEL_R * Math.cos(t), y: c.y + LEVEL_R * Math.sin(t) };
    }),
  ];
  const value =
    p.floorLevel === 0
      ? `±${format.decimal(0, 2)}`
      : `${p.floorLevel > 0 ? "+" : ""}${format.decimal(p.floorLevel / 1000, 2)}`;
  return [
    {
      kind: "arc",
      source: room.id,
      center: c,
      radius: LEVEL_R,
      startAngle: 0,
      sweep: 2 * Math.PI,
      style: "detail",
    },
    { kind: "fill", source: room.id, ring: quarter(0), tone: "cut", style: "detail" },
    { kind: "fill", source: room.id, ring: quarter(Math.PI), tone: "cut", style: "detail" },
    {
      kind: "text",
      source: room.id,
      position: { x: c.x + 90, y: c.y - 25 },
      text: value,
      height: 60,
      rotation: 0,
      align: "left",
      style: "detail",
    },
  ];
};
