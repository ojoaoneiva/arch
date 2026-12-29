/**
 * A room's finishes in 3D (M5B.21, M10.12): the floor material as a thin skin over the room's
 * region, and its walls' materials as thin skins on the wall faces it shows, up to the ceiling
 * height (wall-skins.ts), coloured as the library says.
 */
import {
  DEFAULT_WALL_HEIGHT,
  ROOM,
  type Element,
  type Model,
  type RoomProps,
  type Vec2,
} from "@grafita/core";
import { extrude } from "@grafita/geometry";
import { finishMaterial, surfaceOf } from "../bim/finish-materials.ts";
import { roomRegion } from "../bim/room-region.ts";
import { levelRoomFaces, roomWallMaterial } from "../bim/wall-faces.ts";
import type { Solid, SolidRepresentation } from "./solids.ts";
import { wallSkin } from "./wall-skins.ts";

const SKIN = { floor: 6, gap: 1 };
/** The ceiling's finish (M8): a thin skin just under the ceiling height. */
const ceilingSkin = (element: Element, region: readonly Vec2[], top: number, model: Model) => {
  const p = element.props as unknown as RoomProps;
  const ceiling = finishMaterial(p.ceilingMaterial, model.project);
  if (ceiling === undefined) return [];
  const skin: Solid[] = [
    {
      source: element.id,
      mesh: extrude(region, top - SKIN.floor, top - SKIN.gap),
      material: "ceiling",
      color: ceiling.color,
      finish: surfaceOf(ceiling),
      pickThrough: true,
      skin: true,
    },
  ];
  return skin;
};

const roomSolids = (element: Element, model: Model): readonly Solid[] => {
  const p = element.props as unknown as RoomProps;
  const floor = finishMaterial(p.floorMaterial, model.project);
  const region = roomRegion(model, element);
  if (region === undefined) return [];
  const base = p.floorLevel ?? 0;
  const top = base + (p.ceilingHeight ?? DEFAULT_WALL_HEIGHT);
  const out: Solid[] = ceilingSkin(element, region, top, model);
  if (floor !== undefined)
    out.push({
      source: element.id,
      mesh: extrude(region, base, base + SKIN.floor),
      material: "floor",
      color: floor.color,
      finish: surfaceOf(floor),
      skin: true,
    });
  const faces = levelRoomFaces(model, element.levelId).get(element.id) ?? [];
  const z = { from: base + SKIN.floor, to: top };
  for (const face of faces) {
    const material = finishMaterial(roomWallMaterial(element, face.wall.element.id), model.project);
    if (material !== undefined) out.push(...wallSkin(element.id, face, z, material));
  }
  return out;
};

export const ROOM_SOLIDS: SolidRepresentation = { kind: ROOM, solids: roomSolids };
