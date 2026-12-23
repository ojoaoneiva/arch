/**
 * The room in plan (M2.5): a light fill of its region, its name and its area at the seed. The
 * area text is formatted by the caller (decimal comma in pt-BR), so views stay free of i18n.
 */
import { ROOM, type Element, type RoomProps } from "@grafita/core";
import { area } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import { roomRegion } from "./room-region.ts";

/** Room labels: 2.5 mm names and 2 mm areas at 1:50. */
const NAME_HEIGHT = 125;
const AREA_HEIGHT = 100;

export const createRoomPlan = (
  formatArea: (squareMetres: number) => string,
): PlanRepresentation => ({
  kind: ROOM,
  draw: (element: Element, scope) => {
    const room = element.props as unknown as RoomProps;
    const region = roomRegion(scope.model, element);
    const label = room.number === "" ? room.name : `${room.number} ${room.name}`;
    const text = (y: number, value: string, height: number): DrawingPrimitive => ({
      kind: "text",
      source: element.id,
      position: { x: room.seed.x, y: room.seed.y + y },
      text: value,
      height,
      rotation: 0,
      align: "center",
      style: "detail",
    });
    const out: DrawingPrimitive[] = [text(NAME_HEIGHT * 0.4, label, NAME_HEIGHT)];
    if (region === undefined) return out;
    const fill: DrawingPrimitive = {
      kind: "fill",
      source: element.id,
      ring: region,
      tone: "room",
      style: "detail",
    };
    return [fill, ...out, text(-AREA_HEIGHT * 1.6, formatArea(area(region) / 1e6), AREA_HEIGHT)];
  },
});
