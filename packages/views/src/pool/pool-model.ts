/**
 * A pool in plan and in 3D (M11.12). 3D: a lined basin (bottom and walls), the coping around its
 * rim and the water as one flat face, which the realistic views make ripple. Plan: the water, the
 * basin's edge and the coping's outer edge.
 */
import {
  POOL,
  POOL_SHELL,
  waterOf,
  type Element,
  type Model,
  type PoolProps,
  type Vec2,
} from "@grafita/core";
import { extrude, extrudePolygon, mergeMeshes, triangulate, type Mesh } from "@grafita/geometry";
import { finishMaterial, surfaceOf } from "../bim/finish-materials.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import type { DrawingPrimitive, LineStyle } from "../primitives/primitives.ts";
import type { Solid, SolidRepresentation } from "../solids/solids.ts";
import {
  COPING_THICKNESS,
  grown,
  outerRing,
  poolOf,
  shellRing,
  surfaceHeight,
} from "./pool-parts.ts";

type Rgb = readonly [number, number, number];
/** A basin without a lining of its own: pale tiles, or dark ones under a mirror. */
const TILES: Rgb = [0.78, 0.88, 0.9];
const DARK_TILES: Rgb = [0.09, 0.1, 0.11];
const STONE: Rgb = [0.82, 0.8, 0.76];

const finished = (
  id: string | undefined,
  plain: Rgb,
  model: Model,
): Pick<Solid, "color" | "finish"> => {
  const finish = finishMaterial(id, model.project);
  return finish === undefined
    ? { color: plain }
    : { color: finish.color, finish: surfaceOf(finish) };
};

const basin = (pool: PoolProps): Mesh => {
  const bottom = pool.offset - pool.depth;
  const top = pool.offset - (pool.coping > 0 ? COPING_THICKNESS : 0);
  const shell = shellRing(pool);
  return mergeMeshes([
    extrude(shell, bottom - POOL_SHELL, bottom),
    extrudePolygon([shell, pool.boundary], bottom, top),
  ]);
};

const flat = (ring: readonly Vec2[], z: number): Mesh => ({
  positions: ring.flatMap((p) => [p.x, p.y, z]),
  indices: triangulate(ring),
});

const poolSolids = (element: Element, model: Model): readonly Solid[] => {
  const pool = poolOf(element);
  const source = element.id;
  const water = waterOf(pool.water);
  const lining = pool.water?.preset === "mirror" ? DARK_TILES : TILES;
  const shell: Solid = {
    source,
    mesh: basin(pool),
    material: "structure",
    ...finished(pool.lining, lining, model),
  };
  const coping: Solid = {
    source,
    mesh: extrudePolygon(
      [grown(pool.boundary, pool.coping), pool.boundary],
      pool.offset - COPING_THICKNESS,
      pool.offset,
    ),
    material: "slab",
    ...finished(pool.copingMaterial, STONE, model),
  };
  const z = surfaceHeight(pool);
  return [
    shell,
    ...(pool.coping > 0 ? [coping] : []),
    ...(z === undefined
      ? []
      : [
          {
            source,
            mesh: flat(pool.boundary, z),
            material: "water",
            water: { ...water, depth: pool.depth - pool.waterLevel, opening: outerRing(pool) },
          } as const,
        ]),
  ];
};

export const POOL_SOLIDS: SolidRepresentation = { kind: POOL, solids: poolSolids };

const closed = (element: Element, ring: readonly Vec2[], style: LineStyle): DrawingPrimitive[] =>
  ring.map((a, i) => ({
    kind: "line",
    source: element.id,
    a,
    b: ring[(i + 1) % ring.length] as Vec2,
    style,
  }));

export const poolPlan: PlanRepresentation = {
  kind: POOL,
  draw: (element) => {
    const pool = poolOf(element);
    const water: DrawingPrimitive = {
      kind: "fill",
      source: element.id,
      ring: pool.boundary,
      tone: "water",
      style: "detail",
    };
    return [
      ...(surfaceHeight(pool) === undefined ? [] : [water]),
      ...closed(element, pool.boundary, "object"),
      ...(pool.coping > 0 ? closed(element, grown(pool.boundary, pool.coping), "detail") : []),
    ];
  },
};
