/**
 * Room (RM, M2.5): a click inside a space closed by walls creates a room there, named "Room N"
 * in the interface language; its outline and area follow the walls from then on.
 */
import { addElement, newElementId, ROOM } from "@grafita/core";
import { closedRegions } from "@grafita/views";
import { pointInRing } from "@grafita/geometry";
import { hintOnly, type Tool } from "../tool.ts";

export const ROOM_HINTS = { place: "hint.roomPlace", open: "hint.roomOpen" } as const;

export const createRoomTool = (nameFor: (n: number) => string): Tool => ({
  start: () => hintOnly(ROOM_HINTS.place),
  pointerMove: () => hintOnly(ROOM_HINTS.place),
  pointerDown: (context, point) => {
    const inside = closedRegions(context.model, context.levelId).some((r) => pointInRing(point, r));
    if (!inside) return hintOnly(ROOM_HINTS.open);
    const rooms = [...context.model.elements.values()].filter((e) => e.kind === ROOM).length;
    const props = { seed: point, name: nameFor(rooms + 1), number: "" };
    return {
      ...hintOnly(ROOM_HINTS.place),
      command: addElement({ id: newElementId(), kind: ROOM, levelId: context.levelId, props }),
    };
  },
});
