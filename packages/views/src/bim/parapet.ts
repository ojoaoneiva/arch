/**
 * A slab's parapet (platibanda, M5C.9): a low wall along the slab's edge, standing on its top
 * face. Each edge of the boundary gets a strip `thickness` wide on the inside.
 *
 * Geometry note: walking a ring a → b, the inside lies on the left of every edge when the ring
 * turns counter-clockwise (positive signed area), on the right otherwise; the strip's inner
 * edge is the outer one moved by the thickness along that inward normal. At a corner the
 * strips of the two edges overlap (convex corner), which fills the corner without a gap.
 */
import { DEFAULT_PARAPET_THICKNESS, type SurfaceProps, type Vec2 } from "@grafita/core";
import { signedArea } from "@grafita/geometry";

/** The strip of each edge, as a ring of four points; none without a parapet. */
export const parapetStrips = (p: SurfaceProps): readonly (readonly Vec2[])[] => {
  if (p.parapet === undefined || p.parapet <= 0) return [];
  const t = p.parapetThickness ?? DEFAULT_PARAPET_THICKNESS;
  const ring = p.boundary;
  const inward = signedArea(ring) > 0 ? 1 : -1;
  return ring.flatMap((a, i) => {
    const b = ring[(i + 1) % ring.length] as Vec2;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length < 1) return [];
    const n = { x: (-(b.y - a.y) / length) * inward * t, y: ((b.x - a.x) / length) * inward * t };
    return [[a, b, { x: b.x + n.x, y: b.y + n.y }, { x: a.x + n.x, y: a.y + n.y }]];
  });
};
