/**
 * Generated palms (M8): coconut palm, royal palm and areca, three variants each.
 *
 * A palm is a trunk (a ringed tube that leans a little), a crown of fronds and, for the
 * coconut, a bunch of coconuts. A frond is a rachis (a thin tube arching under its weight)
 * with leaflets on both sides: strips that point forward and outward and droop at the tip,
 * longest in the middle of the frond. Fronds leave the crown around a golden-angle spiral
 * (137.5°), as leaves do, the youngest upright and the oldest hanging.
 */
import {
  add,
  builder,
  cross,
  dot,
  leafletProfile,
  mul,
  norm,
  random,
  strip,
  sub,
  tube,
  type Builder,
  type V3,
} from "./mesh-builder.ts";
import { leafPixels, plainPixels, trunkPixels, type Rgb } from "./plant-textures.ts";
import type { MaterialSpec, PlantPart } from "./plant-document.ts";

export interface PalmSpec {
  readonly height: number;
  readonly radius: readonly [number, number];
  readonly lean: number;
  readonly bulge: number;
  readonly fronds: number;
  readonly frondLength: number;
  readonly pairs: number;
  readonly leaflet: readonly [number, number];
  /** How far a frond's tip sags, as a share of its length. */
  readonly sag: number;
  /** Leaflets in two planes (a feathery royal palm frond) or one (a flat coconut frond). */
  readonly plumose: boolean;
  readonly crownshaft?: readonly [number, number];
  readonly coconuts: number;
  readonly trunk: Rgb;
  readonly leaf: Rgb;
}

const GOLDEN = (137.5 * Math.PI) / 180;

const leafletMaterial = (name: string, colour: Rgb): MaterialSpec => ({
  name,
  color: leafPixels(
    () => 1,
    { base: colour, vein: [colour[0] * 1.25, colour[1] * 1.2, colour[2] * 1.1], veins: 0 },
    128,
  ),
  roughness: 0.55,
});

const trunkPath = (spec: PalmSpec, rnd: () => number, base: V3): V3[] => {
  const angle =
    Math.hypot(base[0], base[2]) > 0
      ? Math.atan2(base[2], base[0]) + 0.4 * (rnd() - 0.5)
      : rnd() * 2 * Math.PI;
  const dir: V3 = [Math.cos(angle), 0, Math.sin(angle)];
  return Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    return add(base, add(mul(dir, spec.lean * t ** 1.6), [0, spec.height * t, 0]));
  });
};

/** A frond's midrib from the crown, leaving at `azimuth` and `elevation`, sagging with `sag`. */
const frondPath = (
  crown: V3,
  [azimuth, elevation]: readonly [number, number],
  length: number,
  sag: number,
): V3[] =>
  Array.from({ length: 13 }, (_, i) => {
    const s = i / 12;
    const out: V3 = [
      Math.cos(azimuth) * Math.cos(elevation),
      Math.sin(elevation),
      Math.sin(azimuth) * Math.cos(elevation),
    ];
    return add(add(crown, mul(out, length * s)), [0, -sag * length * s * s, 0]);
  });

/** The leaflets of one side of a frond. */
/** Plumose leaflets alternate up and down (a feather); flat ones droop a little. */
const liftOf = (spec: PalmSpec, k: number): number => {
  if (!spec.plumose) return -0.15;
  return k % 2 === 0 ? 0.45 : -0.25;
};

const leaflets = (
  b: Builder,
  frond: { readonly path: readonly V3[]; readonly spec: PalmSpec },
  side: number,
  rnd: () => number,
): void => {
  const { path, spec } = frond;
  for (let k = 0; k < spec.pairs; k += 1) {
    const s = 0.1 + (0.88 * k) / spec.pairs;
    const at = s * (path.length - 1);
    const [p0, p1] = [
      path[Math.floor(at)] as V3,
      path[Math.min(path.length - 1, Math.floor(at) + 1)] as V3,
    ];
    const point = add(p0, mul(sub(p1, p0), at - Math.floor(at)));
    const tangent = norm(sub(p1, p0));
    const flat = norm(cross(tangent, [0, 1, 0]));
    const lift = liftOf(spec, k);
    const out = norm(add(add(mul(flat, side), mul(tangent, 0.55)), [0, lift, 0]));
    const across = norm(sub(tangent, mul(out, dot(tangent, out))));
    const length =
      spec.leaflet[0] * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.88 * s))) * (0.9 + 0.2 * rnd());
    strip(b, {
      from: point,
      along: out,
      across,
      length,
      width: spec.leaflet[1],
      droop: (t) => [0, -length * 0.45 * t * t, 0],
      profile: leafletProfile,
      segments: 3,
    });
  }
};

const fronds = (
  spec: PalmSpec,
  crown: V3,
  rnd: () => number,
): { rachis: Builder; leaves: Builder } => {
  const [rachis, leaves] = [builder(), builder()];
  for (let i = 0; i < spec.fronds; i += 1) {
    const age = i / spec.fronds;
    const elevation = 1.1 - 1.5 * age + 0.15 * (rnd() - 0.5);
    const length = spec.frondLength * (0.75 + 0.35 * Math.min(1, age * 2)) * (0.9 + 0.2 * rnd());
    const path = frondPath(
      crown,
      [i * GOLDEN + rnd() * 0.2, elevation],
      length,
      spec.sag * (0.5 + age),
    );
    tube(rachis, path, (t) => spec.frondLength * (0.008 * (1 - t) + 0.0015), {
      sides: 4,
      vRepeat: 1,
    });
    leaflets(leaves, { path, spec }, 1, rnd);
    leaflets(leaves, { path, spec }, -1, rnd);
  }
  return { rachis, leaves };
};

/** A low sphere (a coconut). */
const sphere = (b: Builder, centre: V3, r: number): void => {
  const path = Array.from({ length: 7 }, (_, i) => add(centre, [0, -r + (2 * r * i) / 6, 0]));
  tube(b, path, (t) => r * Math.sin(Math.PI * Math.min(0.999, Math.max(0.001, t))), {
    sides: 8,
    vRepeat: 0.3,
  });
};

/** A royal palm's smooth green crownshaft on top of the trunk, from `top`. */
const crownshaft = (spec: PalmSpec, top: V3): PlantPart | undefined => {
  const shaft = spec.crownshaft;
  if (shaft === undefined) return undefined;
  const mesh = builder();
  tube(
    mesh,
    [top, add(top, [0, shaft[0] / 2, 0]), add(top, [0, shaft[0], 0])],
    (t) => shaft[1] * (1 - 0.25 * t),
    { sides: 12, vRepeat: 1 },
  );
  return {
    material: { name: "crownshaft", color: plainPixels([0.33, 0.45, 0.22]), roughness: 0.45 },
    mesh,
  };
};

/** Coconuts hanging under the crown. */
const coconuts = (spec: PalmSpec, crown: V3): PlantPart => {
  const nuts = builder();
  for (let i = 0; i < spec.coconuts; i += 1) {
    const a = i * GOLDEN;
    sphere(
      nuts,
      add(crown, [Math.cos(a) * 0.22, -0.25 - 0.12 * (i % 3), Math.sin(a) * 0.22]),
      0.11,
    );
  }
  return {
    material: { name: "coconut", color: plainPixels([0.36, 0.42, 0.16], 64, 0.12), roughness: 0.6 },
    mesh: nuts,
  };
};

export const palm = (spec: PalmSpec, seed: number, base: V3 = [0, 0, 0]): PlantPart[] => {
  const rnd = random(seed);
  const path = trunkPath(spec, rnd, base);
  const trunk = builder();
  tube(
    trunk,
    path,
    (t) => spec.radius[0] + (spec.radius[1] - spec.radius[0]) * t + spec.bulge * Math.exp(-t * 10),
    { sides: 12, vRepeat: 1.2 },
  );
  const top = path[path.length - 1] as V3;
  const parts: PlantPart[] = [];
  const shaft = crownshaft(spec, top);
  if (shaft !== undefined) parts.push(shaft);
  const crown = shaft === undefined ? top : add(top, [0, spec.crownshaft?.[0] ?? 0, 0]);
  const { rachis, leaves } = fronds(spec, crown, rnd);
  const bark = trunkPixels(spec.trunk, 6);
  parts.push(
    {
      material: {
        name: `trunk-${spec.trunk.join("-")}`,
        color: bark.color,
        normal: bark.normal,
        roughness: 0.9,
      },
      mesh: trunk,
    },
    {
      material: { name: "rachis", color: plainPixels([0.42, 0.42, 0.22]), roughness: 0.7 },
      mesh: rachis,
    },
    { material: leafletMaterial(`leaflet-${spec.leaf.join("-")}`, spec.leaf), mesh: leaves },
  );
  if (spec.coconuts > 0) parts.push(coconuts(spec, crown));
  return parts;
};

/** A clump (an areca): several stems of different heights around a small circle. */
export const clump = (spec: PalmSpec, stems: number, seed: number): PlantPart[] => {
  const rnd = random(seed);
  return Array.from({ length: stems }, (_, i) => {
    const [a, r] = [i * GOLDEN, 0.06 + 0.14 * Math.sqrt(i / stems)];
    const height = spec.height * (0.55 + 0.45 * rnd());
    const stem: PalmSpec = {
      ...spec,
      height,
      frondLength: spec.frondLength * (0.7 + 0.3 * (height / spec.height)),
    };
    return palm(stem, seed * 31 + i, [Math.cos(a) * r, 0, Math.sin(a) * r]);
  }).flat();
};
