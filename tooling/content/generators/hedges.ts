/**
 * Generated clipped shrubs (M8): a hedge (cerca viva) and a boxwood ball (buxinho topiado).
 *
 * A clipped shrub is a dense dark core (a box or a sphere: the shade deep inside the foliage)
 * covered by thousands of leaf cards: small squares, each showing a cluster of leaves cut out
 * by alpha, set on the surface facing outwards and tilted at random. Seen together they read
 * as clipped foliage with depth, and the core hides the gaps between them.
 */
import {
  add,
  builder,
  cross,
  mul,
  norm,
  perpendicular,
  random,
  sub,
  tube,
  type Builder,
  type V3,
} from "./mesh-builder.ts";
import { noise, plainPixels, type Rgb } from "./plant-textures.ts";
import type { Pixels } from "../codecs.ts";
import type { PlantPart } from "./plant-document.ts";

/** A cluster of small oval leaves on a transparent square. */
export const clusterPixels = (colour: Rgb, seed: number, size = 256): Pixels => {
  const data = new Uint8ClampedArray(size * size * 4);
  const rnd = random(seed);
  for (let l = 0; l < 14; l += 1) {
    const [cx, cy, a] = [0.2 + 0.6 * rnd(), 0.2 + 0.6 * rnd(), rnd() * Math.PI];
    const [len, wid, shade] = [0.16 + 0.08 * rnd(), 0.07 + 0.03 * rnd(), 0.75 + 0.45 * rnd()];
    for (let i = 0; i < size * size; i += 1) {
      const [x, y] = [i % size, Math.floor(i / size)];
      const [dx, dy] = [(x + 0.5) / size - cx, (y + 0.5) / size - cy];
      const [p, q] = [dx * Math.cos(a) + dy * Math.sin(a), -dx * Math.sin(a) + dy * Math.cos(a)];
      const d = (p / len) ** 2 + (q / wid) ** 2;
      if (d > 1) continue;
      const k = shade * (0.85 + 0.3 * (1 - d)) * (0.9 + 0.2 * noise(x / 9, y / 9, seed));
      data.set([colour[0] * 255 * k, colour[1] * 255 * k, colour[2] * 255 * k, 255], i * 4);
    }
  }
  return { width: size, height: size, data };
};

/** A square card at `at`, facing `normal`, turned and tilted at random. */
interface Card {
  readonly at: V3;
  readonly normal: V3;
  readonly size: number;
}

const card = (b: Builder, { at, normal, size }: Card, rnd: () => number): void => {
  const tilted = norm(add(normal, mul(perpendicular(normal), 0.8 * (rnd() - 0.5))));
  const u0 = perpendicular(tilted);
  const turn = rnd() * 2 * Math.PI;
  const u = norm(add(mul(u0, Math.cos(turn)), mul(cross(tilted, u0), Math.sin(turn))));
  const v = cross(tilted, u);
  const h = size / 2;
  const corners: V3[] = [
    add(at, add(mul(u, -h), mul(v, -h))),
    add(at, add(mul(u, h), mul(v, -h))),
    add(at, add(mul(u, h), mul(v, h))),
    add(at, add(mul(u, -h), mul(v, h))),
  ];
  const [i0, i1, i2, i3] = corners.map((c, k) =>
    b.vertex(c, tilted, k === 1 || k === 2 ? 1 : 0, k >= 2 ? 0 : 1),
  );
  b.triangle(i0 as number, i1 as number, i2 as number);
  b.triangle(i0 as number, i2 as number, i3 as number);
};

/** A box from y = 0, `size` = [x, y, z], its faces outward (no bottom). */
const box = (b: Builder, size: V3): void => {
  const [x, y, z] = [size[0] / 2, size[1], size[2] / 2];
  const faces: [V3, V3, V3][] = [
    [
      [0, y, 0],
      [x, 0, 0],
      [0, 0, z],
    ],
    [
      [x, y / 2, 0],
      [0, 0, z],
      [0, y / 2, 0],
    ],
    [
      [-x, y / 2, 0],
      [0, 0, -z],
      [0, y / 2, 0],
    ],
    [
      [0, y / 2, z],
      [-x, 0, 0],
      [0, y / 2, 0],
    ],
    [
      [0, y / 2, -z],
      [x, 0, 0],
      [0, y / 2, 0],
    ],
  ];
  for (const [c, a, bb] of faces) {
    const n = norm(cross(a, bb));
    const ids = [
      sub(sub(c, a), bb),
      sub(add(c, a), bb),
      add(add(c, a), bb),
      add(sub(c, a), bb),
    ].map((p, k) => b.vertex(p, n, k === 1 || k === 2 ? 1 : 0, k >= 2 ? 1 : 0));
    b.triangle(ids[0] as number, ids[1] as number, ids[2] as number);
    b.triangle(ids[0] as number, ids[2] as number, ids[3] as number);
  }
};

/** A point on the hedge's surface (top and four sides), area-weighted, with its normal. */
const onBox = (size: V3, rnd: () => number): [V3, V3] => {
  const [x, y, z] = size;
  const areas = [x * z, y * z, y * z, x * y, x * y];
  let pick = rnd() * areas.reduce((s, a) => s + a, 0);
  const face = areas.findIndex((a) => (pick -= a) < 0);
  const [s, t] = [rnd() - 0.5, rnd()];
  const points: [V3, V3][] = [
    [
      [s * x, y, (t - 0.5) * z],
      [0, 1, 0],
    ],
    [
      [x / 2, t * y, s * z],
      [1, 0, 0],
    ],
    [
      [-x / 2, t * y, s * z],
      [-1, 0, 0],
    ],
    [
      [s * x, t * y, z / 2],
      [0, 0, 1],
    ],
    [
      [s * x, t * y, -z / 2],
      [0, 0, -1],
    ],
  ];
  return points[Math.max(0, face)] as [V3, V3];
};

const CORE: Rgb = [0.06, 0.13, 0.05];
const LEAVES: Rgb = [0.17, 0.36, 0.11];

const parts = (name: string, core: Builder, cards: Builder, seed: number): PlantPart[] => [
  {
    material: { name: `${name}-core`, color: plainPixels(CORE, 64, 0.3), roughness: 0.9 },
    mesh: core,
  },
  {
    material: {
      name: `${name}-leaves`,
      color: clusterPixels(LEAVES, seed),
      roughness: 0.6,
      cutout: true,
    },
    mesh: cards,
  },
];

/** A clipped hedge `size` = [length, height, depth] in metres, about 420 cards per m². */
export const hedge = (size: V3, seed: number): PlantPart[] => {
  const rnd = random(seed);
  const [core, cards] = [builder(), builder()];
  box(core, [size[0] - 0.08, size[1] - 0.04, size[2] - 0.08]);
  const area = size[0] * size[2] + 2 * size[1] * (size[0] + size[2]);
  for (let i = 0; i < Math.round(area * 420); i += 1) {
    const [at, n] = onBox(size, rnd);
    card(cards, { at: add(at, mul(n, -0.03 * rnd())), normal: n, size: 0.11 + 0.05 * rnd() }, rnd);
  }
  return parts("hedge", core, cards, 11);
};

/** A boxwood ball of radius `r`, resting on the ground. */
export const boxwoodBall = (r: number, seed: number): PlantPart[] => {
  const rnd = random(seed);
  const [core, cards] = [builder(), builder()];
  const path: V3[] = Array.from({ length: 11 }, (_, i) => [0, (2 * (r - 0.03) * i) / 10 + 0.03, 0]);
  tube(core, path, (t) => (r - 0.03) * Math.sqrt(Math.max(0.001, 1 - (2 * t - 1) ** 2)), {
    sides: 16,
    vRepeat: 1,
  });
  for (let i = 0; i < Math.round(4 * Math.PI * r * r * 420); i += 1) {
    const [z, a] = [2 * rnd() - 1, rnd() * 2 * Math.PI];
    const n: V3 = [Math.sqrt(1 - z * z) * Math.cos(a), z, Math.sqrt(1 - z * z) * Math.sin(a)];
    if (n[1] < -0.8) continue;
    card(
      cards,
      { at: add([0, r, 0], mul(n, r - 0.03 * rnd())), normal: n, size: 0.1 + 0.04 * rnd() },
      rnd,
    );
  }
  return parts("boxwood", core, cards, 23);
};
