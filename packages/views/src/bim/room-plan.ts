/**
 * The room in plan (M2.5): a light fill of its region, its name and its area at its label point
 * (the seed until the label is moved, M5B.9). The
 * area text is formatted by the caller (decimal comma in pt-BR), so views stay free of i18n.
 */
import {
  ROOM,
  ROOM_SEPARATOR,
  type Element,
  type RoomProps,
  type RoomSeparatorProps,
  type Vec2,
} from "@grafita/core";
import { area } from "@grafita/geometry";
import type { DrawingPrimitive, TextPrimitive } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import { roomRegion } from "./room-region.ts";
import { finishMaterial } from "./finish-materials.ts";
import { floorPattern } from "./floor-pattern.ts";

const patternLines = (element: Element, region: readonly Vec2[]): DrawingPrimitive[] => {
  const material = finishMaterial((element.props as unknown as RoomProps).floorMaterial);
  if (material === undefined) return [];
  return floorPattern(region, material.pattern).map(([a, b]) => ({
    kind: "line",
    source: element.id,
    a,
    b,
    style: "floor",
  }));
};

/** Room labels (design standard, M5B.8): bold 2.5 mm names and 2.3 mm areas at 1:50. */
const NAME_HEIGHT = 125;
const AREA_HEIGHT = 115;

export const createRoomPlan = (
  formatArea: (squareMetres: number) => string,
): PlanRepresentation => ({
  kind: ROOM,
  draw: (element: Element, scope) => {
    const room = element.props as unknown as RoomProps;
    const region = roomRegion(scope.model, element);
    const at = room.label ?? room.seed;
    const label = room.number === "" ? room.name : `${room.number} ${room.name}`;
    const text = (y: number, value: string, height: number): TextPrimitive => ({
      kind: "text",
      source: element.id,
      position: { x: at.x, y: at.y + y },
      text: value,
      height,
      rotation: 0,
      align: "center",
      style: "detail",
    });
    const out: DrawingPrimitive[] = [
      { ...text(NAME_HEIGHT * 0.4, label.toLocaleUpperCase(), NAME_HEIGHT), bold: true },
    ];
    if (region === undefined) return out;
    const fill: DrawingPrimitive = {
      kind: "fill",
      source: element.id,
      ring: region,
      tone: "room",
      style: "detail",
    };
    return [
      fill,
      ...patternLines(element, region),
      ...out,
      text(-AREA_HEIGHT * 1.6, formatArea(area(region) / 1e6), AREA_HEIGHT),
    ];
  },
});

/** A room separator (M5B.9): a faint dashed line, drawn only while separators are shown. */
export const roomSeparatorPlan: PlanRepresentation = {
  kind: ROOM_SEPARATOR,
  draw: (element: Element) => {
    const { start, end } = element.props as unknown as RoomSeparatorProps;
    return [{ kind: "line", source: element.id, a: start, b: end, style: "guide" }];
  },
};
