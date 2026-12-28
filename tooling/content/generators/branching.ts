/**
 * Broadleaf trees from twig scans (M9): a trunk, limbs, branches and twigs as tubes, and the
 * leaves as cards, each card one scanned twig full of leaves.
 *
 * - **Crown:** an ellipsoid over the clear trunk. Every branch heads outwards and its length is
 *   a share of the distance to the ellipsoid along its direction, so the tips end near the
 *   crown's surface and the crown takes the shape asked, whatever the random turns.
 * - **Levels:** limbs leave the top of the trunk around a golden-angle spiral (137.5°), rising by
 *   `rise`; each limb forks into branches, each branch into twigs, turned away from their parent
 *   by `spread` about a random axis. Radii follow da Vinci's rule (a parent's cross-section is
 *   about the sum of its children's), and each tube tapers to its tip.
 * - **Gnarl:** each tube's points wander sideways by a share of its length (olive: a lot).
 * - **Leaves:** the cards go along the outer two thirds of every twig, pointing out of the crown with
 *   a random turn and roll, a few along the branches too, so the crown is not hollow.
 *
 * Metres, Y up (glTF).
 */
import { arc, card } from "./leaf-card.ts";
import type { AtlasRect } from "./frond-atlas.ts";
import {
  add,
  cross,
  dot,
  mul,
  norm,
  perpendicular,
  sub,
  tube,
  type Builder,
  type V3,
} from "./mesh-builder.ts";

const GOLDEN = (137.5 * Math.PI) / 180;

export interface TreeSpec {
  /** Where the crown starts: the clear trunk's height. */
  readonly clear: number;
  /** Crown ellipsoid: horizontal radius and height. */
  readonly crown: { readonly radius: number; readonly height: number };
  readonly trunkRadius: number;
  /** Main limbs, branches per limb, twigs per branch. */
  readonly forks: readonly [number, number, number];
  /** Elevation of the limbs, lowest and highest, radians. */
  readonly rise: readonly [number, number];
  readonly spread: number;
  readonly gnarl: number;
  /** Trunk lean, metres at the crown base, towards `azimuth`. */
  readonly lean: number;
  readonly azimuth: number;
  readonly base: V3;
  /** Twig cards: total count, length in metres. */
  readonly leaves: { readonly count: number; readonly size: number };
}

export interface TreeParts {
  readonly bark: Builder;
  readonly leaves: Builder;
}

interface Ctx {
  readonly spec: TreeSpec;
  readonly rnd: () => number;
  readonly centre: V3;
  readonly rects: readonly AtlasRect[];
  /** Twig tips and the share of the cards each one gets. */
  readonly tips: { path: V3[]; weight: number }[];
}

/** Distance from `p` (inside) along unit `d` to the crown ellipsoid. */
const toCrown = (ctx: Ctx, p: V3, d: V3): number => {
  const { radius, height } = ctx.spec.crown;
  const r: V3 = [radius, height / 2, radius];
  const o = sub(p, ctx.centre).map((x, i) => x / (r[i] ?? 1)) as unknown as V3;
  const v = d.map((x, i) => x / (r[i] ?? 1)) as unknown as V3;
  const [a, b, c] = [dot(v, v), 2 * dot(o, v), dot(o, o) - 1];
  const root = Math.sqrt(Math.max(0, b * b - 4 * a * c));
  return Math.max(0.3, (-b + root) / (2 * a));
};

/** `d` turned by `angle` about a random axis square to it. */
const turned = (d: V3, angle: number, rnd: () => number): V3 => {
  const p = perpendicular(d);
  const q = cross(d, p);
  const roll = rnd() * 2 * Math.PI;
  const axis = add(mul(p, Math.cos(roll)), mul(q, Math.sin(roll)));
  return norm(add(mul(d, Math.cos(angle)), mul(axis, Math.sin(angle))));
};

/** A wandering path from `start` along `d`, `segments` long. */
const wander = (
  ctx: Ctx,
  start: V3,
  d: V3,
  { length, segments }: { length: number; segments: number },
): V3[] => {
  const side = perpendicular(d);
  const other = cross(d, side);
  const [pa, pb] = [ctx.rnd() * 6, ctx.rnd() * 6];
  const g = ctx.spec.gnarl * length;
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments;
    const sway = add(
      mul(side, g * Math.sin(pa + t * 4) * t),
      mul(other, g * Math.sin(pb + t * 5) * t),
    );
    return add(add(start, mul(d, length * t)), add(sway, [0, 0.08 * length * t * t, 0]));
  });
};

const pointAt = (path: readonly V3[], t: number): V3 => {
  const f = t * (path.length - 1);
  const i = Math.min(path.length - 2, Math.floor(f));
  const [a, b] = [path[i] as V3, path[i + 1] as V3];
  return add(a, mul(sub(b, a), f - i));
};

const outward = (ctx: Ctx, p: V3): V3 => {
  const o = sub(p, ctx.centre);
  return norm([o[0], o[1] * 0.6, o[2]]);
};

interface Limb {
  readonly start: V3;
  readonly dir: V3;
  readonly radius: number;
  readonly level: number;
}

const SIDES = [7, 5, 3] as const;
const SEGMENTS = [8, 6, 4] as const;
const SHARE = [0.75, 0.8, 0.95] as const;

/** One tube of the given level and, below the twigs, its children. */
const grow = (ctx: Ctx, bark: Builder, limb: Limb): void => {
  const length =
    toCrown(ctx, limb.start, limb.dir) * (SHARE[limb.level] ?? 0.9) * (0.85 + 0.3 * ctx.rnd());
  const path = wander(ctx, limb.start, limb.dir, { length, segments: SEGMENTS[limb.level] ?? 4 });
  tube(bark, path, (t) => limb.radius * (1 - 0.65 * t), {
    sides: SIDES[limb.level] ?? 3,
    vRepeat: 0.8,
  });
  const forks = ctx.spec.forks[limb.level + 1];
  if (limb.level === 2 || forks === undefined) {
    ctx.tips.push({ path, weight: 1 });
    return;
  }
  ctx.tips.push({ path, weight: 0.4 });
  for (let i = 0; i < forks; i += 1) {
    const t = 0.3 + 0.65 * ((i + ctx.rnd() * 0.7) / forks);
    const at = pointAt(path, t);
    const dir = norm(add(turned(limb.dir, ctx.spec.spread, ctx.rnd), mul(outward(ctx, at), 0.6)));
    grow(ctx, bark, {
      start: at,
      dir,
      radius: limb.radius * Math.sqrt(1 / forks) * (1 - 0.5 * t),
      level: limb.level + 1,
    });
  }
};

/** The trunk: up from the base, leaning, wandering a little; its last point is the crown base. */
const trunkPath = (ctx: Ctx): V3[] => {
  const { spec, rnd } = ctx;
  const dir: V3 = [Math.cos(spec.azimuth), 0, Math.sin(spec.azimuth)];
  const top = spec.clear + spec.crown.height * 0.35;
  const [pa, pb] = [rnd() * 6, rnd() * 6];
  return Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    const g = spec.gnarl * top * 0.5;
    const sway: V3 = [g * Math.sin(pa + t * 3) * t, 0, g * Math.sin(pb + t * 4) * t];
    return add(spec.base, add(add(mul(dir, spec.lean * t ** 1.5), sway), [0, top * t, 0]));
  });
};

/** Twig cards along the outer half of the tips, shared out by weight. */
const leafCards = (ctx: Ctx, leaves: Builder): void => {
  const total = ctx.tips.reduce((n, t) => n + t.weight, 0);
  const { count, size } = ctx.spec.leaves;
  for (const tip of ctx.tips) {
    const n = Math.max(1, Math.round((count * tip.weight) / total));
    for (let i = 0; i < n; i += 1) {
      const at = pointAt(tip.path, 0.3 + 0.7 * ctx.rnd());
      const out = norm(
        add(mul(outward(ctx, at), 0.9), turned([0, 1, 0], Math.PI * ctx.rnd(), ctx.rnd)),
      );
      const along = turned(out, 0.5 * ctx.rnd(), ctx.rnd);
      const azimuth = Math.atan2(along[2], along[0]);
      const elevation = Math.asin(Math.max(-1, Math.min(1, along[1])));
      const rect = ctx.rects[Math.floor(ctx.rnd() * ctx.rects.length)] as AtlasRect;
      const length = size * (0.8 + 0.4 * ctx.rnd());
      const path = arc(at, [azimuth, elevation], { length, sag: 0.15, rows: 2 });
      card(leaves, path, {
        rect,
        width: length * rect.aspect,
        fold: 0.15 * (ctx.rnd() - 0.5),
        roll: 2 * (ctx.rnd() - 0.5),
        across: 1,
      });
    }
  }
};

/** One tree into `parts`: bark tubes and twig cards picked from `rects` at random. */
export const growTree = (
  spec: TreeSpec,
  seed: () => number,
  rects: readonly AtlasRect[],
  parts: TreeParts,
): void => {
  const centre = add(spec.base, [spec.lean, spec.clear + spec.crown.height / 2, 0]);
  const ctx: Ctx = { spec, rnd: seed, centre, rects, tips: [] };
  const trunk = trunkPath(ctx);
  tube(parts.bark, trunk, (t) => spec.trunkRadius * (1 - 0.45 * t + 0.35 * Math.exp(-t * 14)), {
    sides: 10,
    vRepeat: 1.2,
  });
  const [limbs] = spec.forks;
  for (let i = 0; i < limbs; i += 1) {
    const t = 0.55 + 0.45 * ((i + 0.5) / limbs);
    const at = pointAt(trunk, t);
    const elevation = spec.rise[0] + (spec.rise[1] - spec.rise[0]) * ((i * 0.618) % 1);
    const a = i * GOLDEN + 0.4 * ctx.rnd();
    const dir = norm([
      Math.cos(a) * Math.cos(elevation),
      Math.sin(elevation),
      Math.sin(a) * Math.cos(elevation),
    ]);
    grow(ctx, parts.bark, {
      start: at,
      dir,
      radius: spec.trunkRadius * 0.6 * Math.sqrt(3 / limbs),
      level: 0,
    });
  }
  leafCards(ctx, parts.leaves);
};
