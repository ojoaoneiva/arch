/**
 * Furniture in plan (M2.10): what is seen from above. Parts are taken from the highest top down
 * and each shows only what the higher ones leave visible (polygon difference), so a pillow hides
 * the mattress under it like on the reference board. The silhouette is filled to be picked.
 */
import {
  applyAffine,
  compose,
  FURNITURE,
  IDENTITY,
  reflection,
  rotation,
  translation,
  vec2,
  type Affine2,
  type Element,
  type ElementId,
  type FurnitureProps,
  type Vec2,
} from "@grafita/core";
import { differenceRings, unionPolygons, type Ring } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import { furnitureFamily, resolveParams } from "./families.ts";
import type { Part } from "./parts.ts";

const ORIGIN = vec2(0, 0);

/** Family coordinates → plan: optional mirror across the local x axis, rotation, move. */
export const furnitureMatrix = (
  p: Pick<FurnitureProps, "mirrored" | "rotation" | "position">,
): Affine2 => {
  const flip = p.mirrored ? reflection(ORIGIN, vec2(1, 0)) : IDENTITY;
  return compose(compose(flip, rotation(ORIGIN, p.rotation)), translation(p.position));
};

/** The parts of a furniture element, in plan coordinates. */
export const furnitureParts = (props: FurnitureProps): readonly Part[] => {
  const family = furnitureFamily(props.family);
  if (family === undefined) return [];
  const m = furnitureMatrix(props);
  return family.parts(resolveParams(family, props.params)).map((part) => ({
    ...part,
    ring: part.ring.map((q) => applyAffine(m, q)),
  }));
};

const ringLines = (source: ElementId, ring: Ring, style: "object" | "hatch"): DrawingPrimitive[] =>
  ring.map((a, i) => ({ kind: "line", source, a, b: ring[(i + 1) % ring.length] as Vec2, style }));

const DASH = { on: 60, off: 40 } as const;

/** A dashed part as explicit dashes along its outline (or its open polyline). */
const dashes = (source: ElementId, part: Part): DrawingPrimitive[] => {
  const ring = part.ring;
  const count = part.open === true ? ring.length - 1 : ring.length;
  const out: DrawingPrimitive[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = ring[i] as Vec2;
    const b = ring[(i + 1) % ring.length] as Vec2;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    for (let t = 0; t < length; t += DASH.on + DASH.off) {
      const at = (s: number): Vec2 =>
        vec2(a.x + ((b.x - a.x) * s) / length, a.y + ((b.y - a.y) * s) / length);
      out.push({
        kind: "line",
        source,
        a: at(t),
        b: at(Math.min(t + DASH.on, length)),
        style: "object",
      });
    }
  }
  return out;
};

/**
 * Parts seen from above: each shows what higher parts leave visible; the silhouette is filled.
 * A hollow part (a wardrobe cut by the plan) is filled but hides nothing inside it; a bare one
 * (a shower's glass) is neither filled nor hides anything.
 */
export const seenFromAbove = (source: ElementId, all: readonly Part[]): DrawingPrimitive[] => {
  const parts = all.filter((part) => part.dashed !== true);
  const projected = all.filter((part) => part.dashed === true).flatMap((p) => dashes(source, p));
  const sorted = [...parts].sort((a, b) => b.z1 - a.z1);
  let cover: readonly (readonly Ring[])[] = [];
  const hollows: (readonly Ring[])[] = [];
  const lines: DrawingPrimitive[] = [];
  for (const part of sorted) {
    const visible = cover.length === 0 ? [[part.ring]] : differenceRings(part.ring, cover);
    const style = part.detail === true ? "hatch" : "object";
    for (const polygon of visible)
      for (const ring of polygon) lines.push(...ringLines(source, ring, style));
    if (part.see === undefined) cover = unionPolygons([...cover, [part.ring]]);
    else if (part.see === "inside") hollows.push([part.ring]);
  }
  const filled = hollows.length === 0 ? cover : unionPolygons([...cover, ...hollows]);
  const fills: DrawingPrimitive[] = filled.map((polygon) => ({
    kind: "fill",
    source,
    ring: polygon[0] as Ring,
    tone: "object",
    style: "detail",
  }));
  return [...fills, ...lines, ...projected];
};

const cache = new WeakMap<object, readonly DrawingPrimitive[]>();

export const furniturePlan: PlanRepresentation = {
  kind: FURNITURE,
  draw: (element: Element) => {
    const known = cache.get(element);
    if (known !== undefined) return known;
    const drawn = seenFromAbove(
      element.id,
      furnitureParts(element.props as unknown as FurnitureProps),
    );
    cache.set(element, drawn);
    return drawn;
  },
};
