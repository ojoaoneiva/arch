/**
 * The model as a maquette is cut and glued (M10.15, ADR-070), derived for the maquette styles
 * only: the terrain becomes a stack of plates (geometry/terrain/plates.ts) with whole plates
 * under it, and a smooth board levels the ground under the building. The board follows the
 * lowest slabs with some room around them; the plates are cut out there. The model, the plans
 * and the sections do not change (rules 1 and 3).
 */
import { SLAB, STAIR, TERRAIN, type Model, type TerrainProps, type Vec2 } from "@grafita/core";
import {
  extrudeOutline,
  joinRings,
  offsetPolyline,
  signedArea,
  terrainPlates,
  terrainTin,
  tinRange,
  unionRings,
  differencePolygons,
  type Outline,
  type TerrainPlate,
} from "@grafita/geometry";
import { poolHoles } from "../pool/pool-parts.ts";
import type { Solid } from "../solids/solids.ts";
import { ballTree } from "./ball-tree.ts";

export type MaquetteKind = "paper" | "wood";

/** Whole plates under the lowest contour, thick enough to read as a base (mm in the model). */
const BASE_THICKNESS = 1500;
const MAX_BASE_PLATES = 5;
/** Room around the building on its board, and the board's thickness. */
const CLEARANCE = 900;
const BOARD = 200;
/** Slabs this close to the lowest one stand on the board with it. */
const SAME_FLOOR = 400;
/** The gap that shows where two plates meet, as a share of their thickness. */
const JOINT = 0.04;

const heights = (solid: Solid): readonly [number, number] => {
  let [low, high] = [Infinity, -Infinity];
  const p = solid.mesh.positions;
  for (let i = 2; i < p.length; i += 3) {
    low = Math.min(low, p[i] ?? 0);
    high = Math.max(high, p[i] ?? 0);
  }
  return [low, high];
};

/** The upper faces of a solid, seen from above. */
const upperFaces = ({ mesh }: Solid, top: number): Vec2[][] => {
  const rings: Vec2[][] = [];
  for (let i = 0; i + 2 < mesh.indices.length; i += 3) {
    const corners = [0, 1, 2].map((k) => (mesh.indices[i + k] as number) * 3);
    if (corners.some((c) => Math.abs((mesh.positions[c + 2] ?? 0) - top) > 1)) continue;
    rings.push(
      corners.map((c) => ({ x: mesh.positions[c] as number, y: mesh.positions[c + 1] as number })),
    );
  }
  return rings;
};

interface Board {
  readonly outline: Outline;
  readonly top: number;
}

/** What the building stands on, or nothing without a slab. */
const boardOf = (model: Model, solids: readonly Solid[]): Board | undefined => {
  const slabs = solids
    .filter((s) => s.material === "slab" && model.elements.get(s.source)?.kind === SLAB)
    .map((solid) => ({ solid, span: heights(solid) }));
  const top = Math.min(...slabs.map(({ span }) => span[0]));
  if (!Number.isFinite(top)) return undefined;
  const lowest = slabs.filter(({ span }) => span[0] - top < SAME_FLOOR);
  const joined = joinRings(lowest.flatMap(({ solid, span }) => upperFaces(solid, span[1])));
  const grown = joined.map(([outer = []]) =>
    offsetPolyline(outer, true, -CLEARANCE * Math.sign(signedArea(outer))),
  );
  return { outline: unionRings(grown), top };
};

interface Pile {
  readonly plates: readonly TerrainPlate[];
  readonly step: number;
}

/** The contour plates over the whole ones of the base. */
const pileOf = (plates: readonly TerrainPlate[], interval: number): Pile => {
  const [first, second] = plates;
  if (first === undefined) return { plates, step: interval };
  const step = second === undefined ? interval : second.top - first.top;
  const count = Math.min(MAX_BASE_PLATES, Math.max(1, Math.ceil(BASE_THICKNESS / step)));
  const base = Array.from({ length: count }, (_, i) => ({
    top: first.top - (count - i) * step,
    outline: first.outline,
  }));
  return { plates: [...base, ...plates], step };
};

/** The pools dug in the ground, between two heights above project zero (M11.12). */
const holesOf =
  (model: Model, { source }: Solid) =>
  ([z0, z1]: readonly [number, number]): Outline => {
    const level = model.elements.get(source)?.levelId;
    if (level === undefined) return [];
    const base = model.levels.get(level)?.elevation ?? 0;
    return poolHoles(model, level, [z0 - base, z1 - base]).map((ring) => [ring]);
  };

const terrainPieces = (model: Model, solid: Solid, board: Board | undefined): Solid[] => {
  const props = model.elements.get(solid.source)?.props as unknown as TerrainProps;
  const tin = terrainTin(props.boundary, props.points);
  // The level's elevation, which the solid already has and the surface has not.
  const lift = heights(solid)[0] - tinRange(tin)[0];
  const made = terrainPlates(tin, props);
  const { plates, step } = pileOf(made, props.interval);
  const { source, level, faded, pickThrough } = solid;
  const piece = (mesh: Solid["mesh"], material: Solid["material"]): Solid => ({
    source,
    material,
    mesh,
    ...(level === undefined ? {} : { level }),
    ...(faded === undefined ? {} : { faded }),
    ...(pickThrough === undefined ? {} : { pickThrough }),
  });
  const holes = holesOf(model, solid);
  const floor = board === undefined ? Infinity : board.top - BOARD;
  const pieces = plates.map(({ top, outline }) => {
    const [z0, z1] = [top - step * (1 - JOINT) + lift, top + lift];
    const open = board !== undefined && z1 > floor;
    const above = open ? differencePolygons(outline, board.outline) : outline;
    const kept = differencePolygons(above, holes([z0, z1]));
    return piece(extrudeOutline(kept, z0, z1), "terrain");
  });
  if (board === undefined) return pieces;
  // Over a hollow the board is a block down to the first contour's plate.
  const ground = (made[0]?.top ?? 0) + lift;
  const under = Math.min(floor, ground);
  return [...pieces, piece(extrudeOutline(board.outline, under, board.top), "slab")];
};

/** The solids of a maquette; the same ones when there is no terrain to pile up. */
export const maquetteSolids = (
  model: Model,
  solids: readonly Solid[],
  kind: MaquetteKind,
): readonly Solid[] => {
  const kindOf = (solid: Solid) => model.elements.get(solid.source)?.kind;
  const board = boardOf(model, solids);
  return solids.flatMap((solid) => {
    if (kindOf(solid) === TERRAIN) return terrainPieces(model, solid, board);
    if (solid.material === "vegetation" && solid.proxy === true) return ballTree(solid);
    // Stairs are glued up in balsa, like the window frames.
    if (kind === "paper" && kindOf(solid) === STAIR) return [{ ...solid, material: "frame" }];
    return [solid];
  });
};
