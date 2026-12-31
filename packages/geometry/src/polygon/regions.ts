/**
 * Regions enclosed by walls (M2.5): the union of all wall outlines of a level is computed with
 * polygon-clipping (MIT); every hole of that union is a closed region, and a room is the hole
 * around its seed point. Openings do not count: a door leaves the room closed.
 */
import polygonClipping, { type Polygon } from "polygon-clipping";
import { vec2, type Vec2 } from "@grafita/core";
import { area, pointInRing, type Ring } from "./polygon.ts";

const toPair = (ring: Ring): [number, number][] => ring.map((p) => [p.x, p.y]);

/** polygon-clipping closes rings by repeating the first point; drop that repeat. */
const fromPair = (ring: readonly (readonly [number, number])[]): Ring =>
  ring.slice(0, -1).map(([x, y]) => vec2(x, y));

/** Union of rings, as polygons whose first ring is the outline and the rest its holes. */
export const unionRings = (rings: readonly Ring[]): readonly (readonly Ring[])[] => {
  const polygons: Polygon[] = rings.filter((r) => r.length >= 3).map((r) => [toPair(r)]);
  if (polygons.length === 0) return [];
  const [first, ...rest] = polygons as [Polygon, ...Polygon[]];
  return polygonClipping.union(first, ...rest).map((polygon) => polygon.map(fromPair));
};

/** Rounding of joined outlines: neighbours computed apart then share their corners exactly. */
const JOIN_STEP_MM = 0.01;
const snapped = (v: number): number => Math.round(v / JOIN_STEP_MM) * JOIN_STEP_MM;

/**
 * Union for drawing: the corners are rounded first, so pieces that touch become one without a
 * hairline between them, and a set polygon-clipping cannot solve comes back piece by piece.
 */
export const joinRings = (rings: readonly Ring[]): readonly (readonly Ring[])[] => {
  const clean = rings.map((ring) => ring.map((p) => vec2(snapped(p.x), snapped(p.y))));
  try {
    return unionRings(clean);
  } catch {
    return clean.filter((r) => r.length >= 3).map((r) => [r]);
  }
};

/** The smallest hole of the union of `rings` that contains `seed`, if any. */
export const enclosedRegion = (rings: readonly Ring[], seed: Vec2): Ring | undefined => {
  let best: Ring | undefined;
  for (const polygon of unionRings(rings)) {
    for (const hole of polygon.slice(1)) {
      if (!pointInRing(seed, hole)) continue;
      if (best === undefined || area(hole) < area(best)) best = hole;
    }
  }
  return best;
};

/** What of `ring` is not covered by `cover`, as polygons (outline first, then holes). */
export const differenceRings = (
  ring: Ring,
  cover: readonly (readonly Ring[])[],
): readonly (readonly Ring[])[] => {
  if (ring.length < 3) return [];
  const clips: Polygon[] = cover.map((polygon) => polygon.map(toPair));
  return polygonClipping.difference([toPair(ring)], ...clips).map((p) => p.map(fromPair));
};

/** What of a region, as polygons with holes, is left outside another. */
export const differencePolygons = (
  region: readonly (readonly Ring[])[],
  cover: readonly (readonly Ring[])[],
): readonly (readonly Ring[])[] => {
  if (region.length === 0 || cover.length === 0) return region;
  const clip = cover.map((p) => p.map(toPair));
  return polygonClipping
    .difference(
      region.map((p) => p.map(toPair)),
      clip,
    )
    .map((p) => p.map(fromPair));
};

/** Union of polygons that may already have holes. */
export const unionPolygons = (
  polygons: readonly (readonly Ring[])[],
): readonly (readonly Ring[])[] => {
  if (polygons.length === 0) return [];
  const [first, ...rest] = polygons.map((polygon) => polygon.map(toPair)) as [
    Polygon,
    ...Polygon[],
  ];
  return polygonClipping.union(first, ...rest).map((p) => p.map(fromPair));
};

/** The part of a polygon (outline first, then holes) that lies inside a region. */
export const intersectPolygons = (
  polygon: readonly Ring[],
  region: readonly (readonly Ring[])[],
): readonly (readonly Ring[])[] => {
  if (region.length === 0) return [];
  const clip = region.map((p) => p.map(toPair));
  return polygonClipping.intersection([polygon.map(toPair)], clip).map((p) => p.map(fromPair));
};
