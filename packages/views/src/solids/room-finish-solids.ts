/**
 * A room's finishes in 3D (M5B.21): the floor material as a thin skin over the room's region,
 * and the wall finish as a thin skin along the inside of its boundary, up to the ceiling
 * height, coloured as the library says. The skins stand 1 mm inside the room, so they never
 * share a face with the wall or the slab (no flicker). Where a door or window passes in a
 * wall along the boundary the wall skin leaves a gap, so the paint does not close it.
 *
 * Geometry note: the region is a ring; walking it a → b, the inside is on the left of every
 * edge when the ring turns counter-clockwise (positive signed area), on the right otherwise.
 */
import {
  DEFAULT_WALL_HEIGHT,
  ROOM,
  type Element,
  type Model,
  type RoomProps,
  type Vec2,
} from "@grafita/core";
import { extrude, signedArea, type Mesh, mergeMeshes } from "@grafita/geometry";
import { finishMaterial, type SurfaceFinish } from "../bim/finish-materials.ts";
import { roomRegion } from "../bim/room-region.ts";
import { levelWalls, type WallInfo } from "../bim/wall-model.ts";
import { subtract } from "../bim/wall-plan.ts";
import type { Solid, SolidRepresentation } from "./solids.ts";

const SKIN = { floor: 6, wall: 2, gap: 1 };
const PARALLEL = 1e-3;

type Interval = { readonly from: number; readonly to: number };

const along = (a: Vec2, e: Vec2, p: Vec2): number => (p.x - a.x) * e.x + (p.y - a.y) * e.y;

/** The openings of a wall lying along the edge a → b, as stretches of the edge. */
const openingGaps = (walls: readonly WallInfo[], a: Vec2, e: Vec2): Interval[] =>
  walls.flatMap((w) => {
    const cross = w.dir.x * e.y - w.dir.y * e.x;
    const off = Math.abs((a.x - w.props.start.x) * w.dir.y - (a.y - w.props.start.y) * w.dir.x);
    if (Math.abs(cross) > PARALLEL || off > Math.max(w.left, w.right) + 5) return [];
    return w.openings.map(({ span }) => {
      const s = [span.from, span.to].map((t) =>
        along(a, e, { x: w.props.start.x + w.dir.x * t, y: w.props.start.y + w.dir.y * t }),
      );
      return { from: Math.min(...s), to: Math.max(...s) };
    });
  });

const edgeSkins = (region: readonly Vec2[], walls: readonly WallInfo[], z: Interval): Mesh[] => {
  const inward = signedArea(region) > 0 ? 1 : -1;
  return region.flatMap((a, i) => {
    const b = region[(i + 1) % region.length] as Vec2;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length < 1) return [];
    const e = { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
    const n = { x: -e.y * inward, y: e.x * inward };
    const at = (s: number, d: number): Vec2 => ({
      x: a.x + e.x * s + n.x * d,
      y: a.y + e.y * s + n.y * d,
    });
    const [d0, d1] = [SKIN.gap, SKIN.gap + SKIN.wall];
    return subtract({ from: 0, to: length }, openingGaps(walls, a, e)).map((part) =>
      extrude(
        [at(part.from, d0), at(part.to, d0), at(part.to, d1), at(part.from, d1)],
        z.from,
        z.to,
      ),
    );
  });
};

const surfaceOf = ({ pattern, sheen, relief, texture }: SurfaceFinish): SurfaceFinish => ({
  pattern,
  sheen,
  relief,
  ...(texture === undefined ? {} : { texture }),
});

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
  const wall = finishMaterial(p.wallMaterial, model.project);
  if (floor === undefined && wall === undefined && p.ceilingMaterial === undefined) return [];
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
  if (wall !== undefined) {
    const z = { from: base + SKIN.floor, to: top };
    const walls = [...levelWalls(model, element.levelId).values()];
    out.push({
      source: element.id,
      mesh: mergeMeshes(edgeSkins(region, walls, z)),
      material: "wall",
      color: wall.color,
      finish: surfaceOf(wall),
      pickThrough: true,
      skin: true,
    });
  }
  return out;
};

export const ROOM_SOLIDS: SolidRepresentation = { kind: ROOM, solids: roomSolids };
