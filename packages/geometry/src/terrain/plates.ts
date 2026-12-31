/**
 * The terrain as a maquette is built (M10.15, ADR-070): a stack of flat plates, one for each
 * contour height, each covering the ground at that height or above.
 *
 * For a height h every triangle of the TIN is cut by the horizontal plane z = h and its upper
 * part kept (a polygon of three or four corners); joined, seen from above, those parts are the
 * plate. Its outline then has a corner at every triangle edge, so the parts that follow the
 * contour are rounded by cutting corners (Chaikin): each corner is replaced by two points, a
 * quarter of the way along its two sides. The parts along the lot stay straight. Rounding only
 * moves a line inside the corners it had, but two contours can still come close: each plate is
 * kept within the one below, so no plate ever hangs in the air.
 */
import { vec2, type Vec2 } from "@grafita/core";
import type { Ring } from "../polygon/polygon.ts";
import { extrude, mergeMeshes, triangulate, type Mesh } from "../polygon/mesh.ts";
import { intersectPolygons, joinRings } from "../polygon/regions.ts";
import { signedArea } from "../hatch/hatch.ts";
import { segmentDistance } from "../segment/segment.ts";
import { tinRange, type Point3, type Tin } from "./tin.ts";

export type Outline = readonly (readonly Ring[])[];

export interface TerrainPlate {
  /** The height of its upper face. */
  readonly top: number;
  /** Polygons: each an outline and its holes. */
  readonly outline: Outline;
}

export interface PlateRequest {
  readonly boundary: Ring;
  readonly interval: number;
}

/** A small interval over a tall hill takes thicker plates instead of hundreds of them. */
export const MAX_PLATES = 40;
const ON_BOUNDARY = 1;
const ROUNDS = 3;
/** Smaller scraps than this (mm²) are left out. */
const MIN_AREA = 250_000;

/** The part of a triangle at or above h, seen from above. */
const above = (corners: readonly Point3[], h: number): Vec2[] =>
  corners.flatMap((p, i) => {
    const q = corners[(i + 1) % corners.length] as Point3;
    const kept = p.z >= h ? [vec2(p.x, p.y)] : [];
    if (p.z >= h === q.z >= h) return kept;
    const t = (h - p.z) / (q.z - p.z);
    return [...kept, vec2(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t)];
  });

const regionAbove = (tin: Tin, h: number): Outline => {
  const parts: Vec2[][] = [];
  for (let i = 0; i + 2 < tin.triangles.length; i += 3) {
    const corners = tin.triangles.slice(i, i + 3).map((k) => tin.points[k] as Point3);
    const part = above(corners, h);
    if (part.length >= 3) parts.push(part);
  }
  return joinRings(parts);
};

const onBoundary = (p: Vec2, boundary: Ring): boolean =>
  boundary.some(
    (a, i) => segmentDistance(p, a, boundary[(i + 1) % boundary.length] as Vec2) < ON_BOUNDARY,
  );

const between = (a: Vec2, b: Vec2, t: number): Vec2 =>
  vec2(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);

/** Cuts the corners that are not on the lot's boundary. */
const rounded = (ring: Ring, boundary: Ring): Ring => {
  let points = ring.map((p) => ({ p, fixed: onBoundary(p, boundary) }));
  for (let round = 0; round < ROUNDS; round += 1) {
    const before = points;
    points = before.flatMap((at, i) => {
      if (at.fixed) return [at];
      const previous = before[(i + before.length - 1) % before.length] ?? at;
      const next = before[(i + 1) % before.length] ?? at;
      return [
        { p: between(at.p, previous.p, 0.25), fixed: false },
        { p: between(at.p, next.p, 0.25), fixed: false },
      ];
    });
  }
  return points.map(({ p }) => p);
};

const smooth = (outline: Outline, boundary: Ring): Outline =>
  outline.flatMap(([outer = [], ...holes]) =>
    Math.abs(signedArea(outer)) < MIN_AREA
      ? []
      : [
          [
            rounded(outer, boundary),
            ...holes
              .filter((hole) => Math.abs(signedArea(hole)) >= MIN_AREA)
              .map((hole) => rounded(hole, boundary)),
          ],
        ],
  );

/** The plates from the lowest, which covers the whole lot, to the highest. */
export const terrainPlates = (
  tin: Tin,
  { boundary, interval }: PlateRequest,
): readonly TerrainPlate[] => {
  if (tin.triangles.length === 0 || !(interval > 0)) return [];
  const [low, high] = tinRange(tin);
  const step = interval * Math.max(1, Math.ceil((high - low) / interval / MAX_PLATES));
  const first = Math.floor(low / step);
  const plates: TerrainPlate[] = [{ top: first * step, outline: [[boundary]] }];
  for (let k = first + 1; k * step <= high; k += 1) {
    const below = (plates.at(-1) as TerrainPlate).outline;
    const outline = smooth(regionAbove(tin, k * step), boundary).flatMap((polygon) =>
      intersectPolygons(polygon, below),
    );
    if (outline.length === 0) break;
    plates.push({ top: k * step, outline });
  }
  return plates;
};

const counterClockwise = (ring: Ring): Ring => (signedArea(ring) >= 0 ? ring : [...ring].reverse());

/** A polygon with holes extruded from z0 to z1 (z1 > z0). */
export const extrudePolygon = (polygon: readonly Ring[], z0: number, z1: number): Mesh => {
  const [outer = [], ...holes] = polygon;
  if (holes.length === 0) return extrude(outer, z0, z1);
  if (outer.length < 3 || z1 <= z0) return { positions: [], indices: [] };
  // Holes run the other way round, so their sides face into the hole.
  const rings = [
    counterClockwise(outer),
    ...holes.map((hole) => [...counterClockwise(hole)].reverse()),
  ];
  const flat = rings.flat();
  const n = flat.length;
  const positions = [z0, z1].flatMap((z) => flat.flatMap((p) => [p.x, p.y, z]));
  const caps = triangulate(rings[0] ?? [], rings.slice(1));
  const indices: number[] = [];
  for (let i = 0; i + 2 < caps.length; i += 3) {
    const [a, b, c] = [caps[i] as number, caps[i + 1] as number, caps[i + 2] as number];
    indices.push(a, c, b, a + n, b + n, c + n);
  }
  let start = 0;
  for (const ring of rings) {
    ring.forEach((_, k) => {
      const [i, j] = [start + k, start + ((k + 1) % ring.length)];
      indices.push(i, j, j + n, i, j + n, i + n);
    });
    start += ring.length;
  }
  return { positions, indices };
};

export const extrudeOutline = (outline: Outline, z0: number, z1: number): Mesh =>
  mergeMeshes(outline.map((polygon) => extrudePolygon(polygon, z0, z1)));
