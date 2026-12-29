/**
 * The room in plan (M2.5): a light fill of its region, its name and its area at its label point
 * (the seed until the label is moved, M5B.9). The
 * area text is formatted by the caller (decimal comma in pt-BR), so views stay free of i18n.
 */
import {
  ROOM,
  ROOM_SEPARATOR,
  type Element,
  type Project,
  type RoomProps,
  type RoomSeparatorProps,
  type Vec2,
} from "@grafita/core";
import { area as areaOf } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { chordAt, labelTexts, nameLines } from "./room-label.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import { roomRegion } from "./room-region.ts";
import { finishMaterial } from "./finish-materials.ts";
import { floorPattern } from "./floor-pattern.ts";
import { isWetArea } from "./wet-area.ts";

const patternLines = (
  element: Element,
  region: readonly Vec2[],
  project: Project,
): DrawingPrimitive[] => {
  const room = element.props as unknown as RoomProps;
  const material = finishMaterial(room.floorMaterial, project);
  // Tiles are drawn in wet areas only (M10.3); elsewhere the material shows in 3D.
  if (material === undefined || !isWetArea(room)) return [];
  return floorPattern(region, material.pattern, room.patternOrigin).map(([a, b]) => ({
    kind: "line",
    source: element.id,
    a,
    b,
    style: "floor",
  }));
};

export const createRoomPlan = (
  formatArea: (squareMetres: number) => string,
): PlanRepresentation => ({
  kind: ROOM,
  draw: (element: Element, scope) => {
    const room = element.props as unknown as RoomProps;
    const region = roomRegion(scope.model, element);
    const at = room.label ?? room.seed;
    const name = (
      room.number === "" ? room.name : `${room.number} ${room.name}`
    ).toLocaleUpperCase();
    const lines = nameLines(name, region === undefined ? 0 : chordAt(region, at));
    if (region === undefined) return labelTexts({ source: element.id, at, lines });
    const fill: DrawingPrimitive = {
      kind: "fill",
      source: element.id,
      ring: region,
      tone: "room",
      style: "detail",
    };
    const area = formatArea(areaOf(region) / 1e6);
    return [
      fill,
      ...patternLines(element, region, scope.model.project),
      ...labelTexts({ source: element.id, at, lines, area }),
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
