/**
 * The reflected ceiling plan (M3.8, board E02): rooms show their ceiling finish and height
 * (pé-direito) instead of the floor area; a lowered ceiling (rebaixo) is tinted.
 */
import type { Element, Model, RoomProps } from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { roomRegion } from "../bim/room-region.ts";
import type { ViewFormat } from "./view-format.ts";

const NAME_HEIGHT = 110;
const NOTE_HEIGHT = 65;

export const ceilingRoomPrimitives = (
  model: Model,
  room: Element,
  format: ViewFormat,
): DrawingPrimitive[] => {
  const p = room.props as unknown as RoomProps;
  const region = roomRegion(model, room);
  const text = (
    dy: number,
    value: string,
    height: number,
    style: "note" | "detail",
  ): DrawingPrimitive => ({
    kind: "text",
    source: room.id,
    position: { x: p.seed.x, y: p.seed.y + dy },
    text: value,
    height,
    rotation: 0,
    align: "center",
    style,
  });
  const out: DrawingPrimitive[] = [];
  if (region !== undefined) {
    out.push({
      kind: "fill",
      source: room.id,
      ring: region,
      tone: p.ceilingFinish === "drop" ? "ceiling" : "room",
      style: "detail",
    });
  }
  out.push(text(60, p.name, NAME_HEIGHT, "note"));
  if (p.ceilingFinish !== undefined)
    out.push(text(-80, format.text(`ceiling.${p.ceilingFinish}`), NOTE_HEIGHT, "detail"));
  if (p.ceilingHeight !== undefined) {
    out.push(
      text(
        -200,
        `${format.text("ceiling.height")} ${format.decimal(p.ceilingHeight / 1000, 2)} m`,
        NOTE_HEIGHT,
        "detail",
      ),
    );
  }
  return out;
};
