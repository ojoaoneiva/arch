/**
 * Materiais (M5B.21): pick a finish in Properties, then click inside rooms to apply it. A floor
 * material goes to the room's floor (its pattern shows in plan at once), a wall finish to its
 * walls. The tool stays on, so one material can be laid room after room. Since M8 it also lays
 * the content library's materials and the project's imported ones, on the surface chosen
 * (by the material's kind, or the floor, the walls or the ceiling).
 */
import { ROOM, setElementProps, type Element, type Vec2 } from "@grafita/core";
import { area, insidePolygon } from "@grafita/geometry";
import { finishMaterial, roomRegion } from "@grafita/views";
import { hintOnly, NO_PREVIEW, type Tool, type ToolContext, type ToolStep } from "../tool.ts";

export const MATERIAL_HINTS = { pick: "hint.materialPick", none: "hint.materialNone" } as const;

/** The smallest room of the level whose region holds `point`. */
export const roomAt = (c: ToolContext, point: Vec2): Element | undefined => {
  let best: { readonly room: Element; readonly size: number } | undefined;
  for (const e of c.model.elements.values()) {
    if (e.kind !== ROOM || e.levelId !== c.levelId) continue;
    const region = roomRegion(c.model, e);
    if (region === undefined || !insidePolygon(region, point)) continue;
    const size = Math.abs(area(region));
    if (best === undefined || size < best.size) best = { room: e, size };
  }
  return best?.room;
};

const KEYS = { floor: "floorMaterial", wall: "wallMaterial", ceiling: "ceilingMaterial" } as const;

const paint = (c: ToolContext, point: Vec2): ToolStep => {
  const room = roomAt(c, point);
  const material = finishMaterial(c.defaults.material, c.model.project);
  if (room === undefined || material === undefined) return hintOnly(MATERIAL_HINTS.none);
  const surface = c.defaults.materialSurface;
  const key = KEYS[surface === "auto" ? material.group : surface];
  return {
    hintKey: MATERIAL_HINTS.pick,
    preview: NO_PREVIEW,
    command: setElementProps(room.id, { ...room.props, [key]: material.id }),
  };
};

export const createMaterialTool = (): Tool => ({
  repeats: true,
  start: () => hintOnly(MATERIAL_HINTS.pick),
  pointerMove: (c, point) => ({
    hintKey: MATERIAL_HINTS.pick,
    preview: NO_PREVIEW,
    hover: roomAt(c, point)?.id,
  }),
  pointerDown: paint,
});
