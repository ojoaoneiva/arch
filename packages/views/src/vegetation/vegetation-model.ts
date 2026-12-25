/**
 * Vegetation in plan and in the simple 3D (M5C.17, ADR-059). Plan: the canopy as a lobed
 * outline (a tree is drawn as seen from above, its crown wavy at the edge), the trunk as a
 * small circle and a few strokes from it; a bush has no trunk. 3D and sections: a trunk as a
 * prism and the crown as a faceted ellipsoid, light enough for the working views; the
 * realistic render replaces both with a grown tree (render3d, ez-tree).
 */
import {
  VEGETATION,
  vec2,
  type Element,
  type ElementId,
  type VegetationProps,
  type VegetationSpecies,
  type Vec2,
} from "@grafita/core";
import { extrude, mergeMeshes, type Mesh } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import type { Solid, SolidRepresentation } from "../solids/solids.ts";

const LOBES = 9;
const POINTS = 54;
const TRUNK_SIDES = 8;
const CROWN = { around: 10, up: 6 } as const;
/** sRGB colours of the simple 3D: bark and leaves. */
const BARK = [0.42, 0.33, 0.25] as const;
const LEAVES = [0.36, 0.5, 0.3] as const;

/** Share of the height under the crown, and the trunk's width, by species. */
const SHAPE: Readonly<Record<VegetationSpecies, { clear: number; trunk: number }>> = {
  oak: { clear: 0.3, trunk: 0.06 },
  ash: { clear: 0.35, trunk: 0.05 },
  aspen: { clear: 0.3, trunk: 0.04 },
  pine: { clear: 0.2, trunk: 0.05 },
  bush: { clear: 0, trunk: 0 },
  "ipe-yellow": { clear: 0.35, trunk: 0.05 },
  "ipe-purple": { clear: 0.35, trunk: 0.05 },
};

/** The crown's colour in the simple 3D when it is not leaf green: the ipês in bloom (M8). */
const BLOOM: Partial<Record<VegetationSpecies, readonly [number, number, number]>> = {
  "ipe-yellow": [0.93, 0.76, 0.2],
  "ipe-purple": [0.74, 0.45, 0.72],
};

/** A pseudo-random number in [0, 1) from the seed and an index: the same tree every time. */
const noise = (seed: number, i: number): number => {
  const x = Math.sin(seed * 12.9898 + i * 78.233) * 43_758.5453;
  return x - Math.floor(x);
};

/** The canopy outline: a circle whose radius waves in `LOBES` lobes, jittered by the seed. */
export const canopyRing = (p: VegetationProps): Vec2[] => {
  const r = p.canopy / 2;
  return Array.from({ length: POINTS }, (_, i) => {
    const t = p.rotation + (2 * Math.PI * i) / POINTS;
    const wave = 0.9 + 0.1 * Math.abs(Math.cos((LOBES * (t - p.rotation)) / 2));
    const k = wave * (0.95 + 0.05 * noise(p.seed, i % LOBES));
    return vec2(p.position.x + r * k * Math.cos(t), p.position.y + r * k * Math.sin(t));
  });
};

/** The closed outline through `ring`, one line per side. */
const lines = (source: ElementId, ring: readonly Vec2[]): DrawingPrimitive[] =>
  ring.map((a, i) => ({
    kind: "line",
    source,
    a,
    b: ring[(i + 1) % ring.length] as Vec2,
    style: "object",
  }));

const planOf = (element: Element): DrawingPrimitive[] => {
  const p = element.props as unknown as VegetationProps;
  const c = p.position;
  const out = lines(element.id, canopyRing(p));
  if (p.species === "bush") return out;
  const trunk = Math.max(60, p.height * SHAPE[p.species].trunk * 0.5);
  out.push({
    kind: "arc",
    source: element.id,
    center: c,
    radius: trunk,
    startAngle: 0,
    sweep: 2 * Math.PI,
    style: "object",
  });
  for (let i = 0; i < 6; i += 1) {
    const t = p.rotation + (2 * Math.PI * i) / 6 + 0.3 * noise(p.seed, i);
    const [a, b] = [trunk * 1.6, (p.canopy / 2) * (0.35 + 0.2 * noise(p.seed, i + 7))];
    const at = (r: number): Vec2 => vec2(c.x + r * Math.cos(t), c.y + r * Math.sin(t));
    out.push({ kind: "line", source: element.id, a: at(a), b: at(b), style: "object" });
  }
  return out;
};

export const vegetationPlan: PlanRepresentation = { kind: VEGETATION, draw: planOf };

const circle = (c: Vec2, r: number, sides: number): Vec2[] =>
  Array.from({ length: sides }, (_, i) => {
    const t = (2 * Math.PI * i) / sides;
    return vec2(c.x + r * Math.cos(t), c.y + r * Math.sin(t));
  });

/** A faceted ellipsoid: `around` meridians, `up` parallels, poles at the bottom and top. */
export const ellipsoid = (
  c: { x: number; y: number; z: number },
  r: { xy: number; z: number },
): Mesh => {
  const positions: number[] = [];
  for (let j = 0; j <= CROWN.up; j += 1) {
    const phi = (Math.PI * j) / CROWN.up;
    for (let i = 0; i < CROWN.around; i += 1) {
      const t = (2 * Math.PI * i) / CROWN.around;
      const ring = Math.sin(phi) * r.xy;
      positions.push(c.x + ring * Math.cos(t), c.y + ring * Math.sin(t), c.z - Math.cos(phi) * r.z);
    }
  }
  const indices: number[] = [];
  for (let j = 0; j < CROWN.up; j += 1) {
    for (let i = 0; i < CROWN.around; i += 1) {
      const a = j * CROWN.around + i;
      const b = j * CROWN.around + ((i + 1) % CROWN.around);
      const [c2, d] = [a + CROWN.around, b + CROWN.around];
      indices.push(a, b, d, a, d, c2);
    }
  }
  return { positions, indices };
};

const solidsOf = (element: Element): readonly Solid[] => {
  const p = element.props as unknown as VegetationProps;
  const shape = SHAPE[p.species];
  const base = p.baseOffset;
  const clear = p.height * shape.clear;
  const crownHeight = p.height - clear;
  const crown = ellipsoid(
    { x: p.position.x, y: p.position.y, z: base + clear + crownHeight / 2 },
    { xy: p.canopy / 2, z: crownHeight / 2 },
  );
  const color = BLOOM[p.species] ?? LEAVES;
  const leaves: Solid = { source: element.id, mesh: crown, material: "vegetation", color };
  if (shape.trunk === 0) return [leaves];
  const ring = circle(p.position, Math.max(60, (p.height * shape.trunk) / 2), TRUNK_SIDES);
  const trunk = mergeMeshes([extrude(ring, base, base + clear + crownHeight * 0.3)]);
  return [{ source: element.id, mesh: trunk, material: "vegetation", color: BARK }, leaves];
};

export const VEGETATION_SOLIDS: SolidRepresentation = { kind: VEGETATION, solids: solidsOf };
