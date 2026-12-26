/**
 * Coconut palms from leaf scans (M9): a young palm, a tall one and a clump of three.
 *
 * A frond is one card (a narrow surface) carrying a whole scanned frond, cut out by its alpha:
 * the leaflets' detail comes from the scan, not from triangles. The card follows the rachis
 * (the frond's midrib), arching under its weight, and is folded along it into an inverted V,
 * as coconut leaflets hang on both sides; the fold deepens towards the tip. Fronds leave the
 * crown around a golden-angle spiral (137.5°): the youngest upright, the oldest arching down,
 * and dry ones hanging against the trunk (the "skirt"). A frond is ~100 triangles.
 *
 * The trunk is a ringed tube with the bark scan tiled around it, leaning and curving more the
 * higher it goes. The crown's base is a short tube with the fibrous petiole of the dry scan.
 *
 * Metres, Y up (glTF).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decodeImage, type Pixels } from "../codecs.ts";
import { atlas, bled, cropped, keyed, normalsOf, yellowed, type AtlasRect } from "./frond-atlas.ts";
import {
  add,
  builder,
  cross,
  mul,
  norm,
  random,
  sub,
  tube,
  type Builder,
  type V3,
} from "./mesh-builder.ts";
import type { PlantPart } from "./plant-document.ts";

const GOLDEN = (137.5 * Math.PI) / 180;
const [ROWS, ACROSS] = [14, 4];

export interface CrownSpec {
  readonly green: number;
  readonly dry: number;
  readonly frondLength: number;
  /** Elevation of the youngest and the oldest green frond, radians. */
  readonly rise: readonly [number, number];
}

export interface StemSpec {
  readonly height: number;
  readonly lean: number;
  /** Direction of the lean, radians around Y. */
  readonly azimuth: number;
  readonly base: V3;
  readonly crown: CrownSpec;
}

interface Textures {
  readonly fronds: Pixels;
  readonly rects: readonly [AtlasRect, AtlasRect, AtlasRect];
  readonly bark: Pixels;
  readonly barkNormal: Pixels;
}

const scan = async (name: string): Promise<Pixels> =>
  decodeImage(
    new Uint8Array(readFileSync(join(process.cwd(), "tooling/content/inputs/coconut", name))),
  );

let loaded: Promise<Textures> | undefined;

/** The atlas (green, yellowing, dry) and the bark, from `inputs/coconut`, once. */
const textures = (): Promise<Textures> => {
  loaded ??= (async () => {
    const green = cropped(keyed(await scan("frond-green.jpg")));
    const dry = cropped(keyed(await scan("frond-dry.jpg")));
    const { pixels, rects } = atlas([green, yellowed(green, 0.4), dry]);
    const bark = await scan("trunk.jpg");
    return {
      fronds: bled(pixels),
      rects: rects as unknown as Textures["rects"],
      bark,
      barkNormal: normalsOf(bark, 6),
    };
  })();
  return loaded;
};

/** A small texture of one colour (the coconuts). */
const flat = (colour: readonly [number, number, number]): Pixels => ({
  width: 4,
  height: 4,
  data: new Uint8ClampedArray(64).map((_, i) => (i % 4 === 3 ? 255 : (colour[i % 4] ?? 0) * 255)),
});

/** A card along `path`, `width` wide, folded by `fold` (drop per metre from the midrib). */
const card = (
  b: Builder,
  path: readonly V3[],
  { rect, width, fold, roll }: { rect: AtlasRect; width: number; fold: number; roll: number },
): void => {
  const rows: number[] = [];
  path.forEach((p, i) => {
    const s = i / (path.length - 1);
    const along = norm(
      sub(path[Math.min(i + 1, path.length - 1)] as V3, path[Math.max(i - 1, 0)] as V3),
    );
    const flat = norm(cross(along, [0, 1, 0]));
    const side = norm(add(flat, mul(cross(flat, along), roll)));
    const up = norm(cross(side, along));
    const v = rect.v1 - s * (rect.v1 - rect.v0);
    for (let k = 0; k <= ACROSS; k += 1) {
      const x = (k / ACROSS - 0.5) * width;
      const drop = fold * (0.6 + 0.8 * s) * Math.abs(x);
      const n = norm(add(up, mul(side, x > 0 ? fold : -fold)));
      const u = rect.u0 + (k / ACROSS) * (rect.u1 - rect.u0);
      const index = b.vertex(add(add(p, mul(side, x)), mul(up, -drop)), n, u, v);
      if (k === 0) rows.push(index);
    }
  });
  rows.forEach((c, i) => {
    if (i === 0) return;
    const a = rows[i - 1] ?? 0;
    for (let k = 0; k < ACROSS; k += 1) {
      b.triangle(a + k, a + k + 1, c + k + 1);
      b.triangle(a + k, c + k + 1, c + k);
    }
  });
};

/** The rachis from `crown`: out along azimuth and elevation, sagging as `sag` × length. */
const rachis = (
  crown: V3,
  [azimuth, elevation]: readonly [number, number],
  length: number,
  sag: number,
): V3[] => {
  const out: V3 = [
    Math.cos(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    Math.sin(azimuth) * Math.cos(elevation),
  ];
  return Array.from({ length: ROWS + 1 }, (_, i) => {
    const s = i / ROWS;
    return add(add(crown, mul(out, length * s)), [0, -sag * length * s * s, 0]);
  });
};

const greenFronds = (
  b: Builder,
  crown: V3,
  spec: CrownSpec,
  ctx: { rects: Textures["rects"]; rnd: () => number },
): void => {
  const { rnd, rects } = ctx;
  for (let i = 0; i < spec.green; i += 1) {
    const age = i / Math.max(1, spec.green - 1);
    const elevation = spec.rise[0] + (spec.rise[1] - spec.rise[0]) * age + 0.15 * (rnd() - 0.5);
    const length = spec.frondLength * (0.7 + 0.3 * Math.min(1, age * 1.6)) * (0.9 + 0.2 * rnd());
    const rect = age > 0.75 && rnd() < 0.35 ? rects[1] : rects[0];
    const path = rachis(crown, [i * GOLDEN + 0.3 * rnd(), elevation], length, 0.22 + 0.6 * age);
    card(b, path, {
      rect,
      width: length * rect.aspect * 0.75,
      fold: 0.85 + 0.3 * rnd(),
      roll: 0.25 * (rnd() - 0.5),
    });
  }
};

const dryFronds = (
  b: Builder,
  crown: V3,
  spec: CrownSpec,
  ctx: { rects: Textures["rects"]; rnd: () => number },
): void => {
  const { rnd, rects } = ctx;
  for (let i = 0; i < spec.dry; i += 1) {
    const length = spec.frondLength * (0.55 + 0.2 * rnd());
    const path = rachis(
      add(crown, [0, -0.15, 0]),
      [i * GOLDEN + 1.1 + 0.4 * rnd(), -1.25 - 0.2 * rnd()],
      length,
      0.05,
    );
    card(b, path, {
      rect: rects[2],
      width: length * rects[2].aspect * 0.6,
      fold: 1.1,
      roll: 0.3 * (rnd() - 0.5),
    });
  }
};

/** The trunk's spine: up, leaning towards `azimuth`, more so near the top. */
const spine = (stem: StemSpec, rnd: () => number): V3[] => {
  const dir: V3 = [Math.cos(stem.azimuth), 0, Math.sin(stem.azimuth)];
  const wobble = rnd() * 6;
  return Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    const sway = 0.04 * stem.height * Math.sin(wobble + t * 5) * t;
    return add(stem.base, add(mul(dir, stem.lean * t ** 1.8 + sway), [0, stem.height * t, 0]));
  });
};

/** A coconut bunch and the crown's fibrous base, around the top of the trunk. */
const crownBase = (bases: Builder, nuts: Builder, top: V3, rect: AtlasRect): void => {
  const petiole = {
    u0: rect.u0 + 0.46 * (rect.u1 - rect.u0),
    u1: rect.u0 + 0.54 * (rect.u1 - rect.u0),
    v0: 0.82 * rect.v1,
    v1: 0.97 * rect.v1,
  };
  const mapped: Builder = {
    ...bases,
    vertex: (p, n, u, v) =>
      bases.vertex(
        p,
        n,
        petiole.u0 + u * (petiole.u1 - petiole.u0),
        petiole.v0 + (v % 1) * (petiole.v1 - petiole.v0),
      ),
  };
  tube(
    mapped,
    [add(top, [0, -0.7, 0]), add(top, [0, -0.3, 0]), add(top, [0, 0.1, 0])],
    (t) => 0.2 + 0.12 * Math.sin(Math.PI * t),
    { sides: 8, vRepeat: 0.8 },
  );
  for (let i = 0; i < 7; i += 1) {
    const a = i * GOLDEN;
    const c = add(top, [Math.cos(a) * 0.26, -0.35 - 0.1 * (i % 3), Math.sin(a) * 0.26]);
    tube(
      nuts,
      [add(c, [0, -0.11, 0]), c, add(c, [0, 0.11, 0])],
      (t) => 0.12 * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))),
      { sides: 7, vRepeat: 0.3 },
    );
  }
};

/** One stem: trunk, crown base, coconuts and fronds, into the shared builders. */
const stem = (
  spec: StemSpec,
  seed: number,
  parts: Record<"trunk" | "fronds" | "nuts", Builder>,
  rects: Textures["rects"],
): void => {
  const rnd = random(seed);
  const path = spine(spec, rnd);
  tube(parts.trunk, path, (t) => 0.13 + 0.05 * (1 - t) + 0.1 * Math.exp(-t * 18), {
    sides: 10,
    vRepeat: 0.7,
  });
  const top = path[path.length - 1] as V3;
  crownBase(parts.fronds, parts.nuts, top, rects[2]);
  const crown = add(top, [0, 0.05, 0]);
  greenFronds(parts.fronds, crown, spec.crown, { rects, rnd });
  dryFronds(parts.fronds, crown, spec.crown, { rects, rnd });
};

/** A palm of one or more stems as plant parts (fronds, trunk, coconuts). */
export const coconutPalm = async (
  stems: readonly StemSpec[],
  seed: number,
): Promise<PlantPart[]> => {
  const tex = await textures();
  const parts = { trunk: builder(), fronds: builder(), nuts: builder() };
  stems.forEach((s, i) => {
    stem(s, seed * 31 + i, parts, tex.rects);
  });
  return [
    {
      material: { name: "coconut-frond", color: tex.fronds, roughness: 0.6, cutout: true },
      mesh: parts.fronds,
    },
    {
      material: { name: "coconut-trunk", color: tex.bark, normal: tex.barkNormal, roughness: 0.9 },
      mesh: parts.trunk,
    },
    {
      material: {
        name: "coconut",
        color: flat([0.33, 0.36, 0.14]),
        roughness: 0.6,
      },
      mesh: parts.nuts,
    },
  ];
};

const crown = (green: number, dry: number, frondLength: number): CrownSpec => ({
  green,
  dry,
  frondLength,
  rise: [0.95, -0.7],
});

/** The three palms of the reference: young, tall, and a clump of three leaning stems. */
export const COCONUTS: readonly (readonly StemSpec[])[] = [
  [{ height: 4.2, lean: 0.35, azimuth: 0.4, base: [0, 0, 0], crown: crown(24, 4, 4.0) }],
  [{ height: 11, lean: 0.8, azimuth: 2.1, base: [0, 0, 0], crown: crown(20, 9, 4.4) }],
  [
    { height: 10.5, lean: 2.2, azimuth: 2.6, base: [0, 0, 0], crown: crown(16, 6, 4.2) },
    { height: 9.2, lean: 1.0, azimuth: 0.9, base: [0.35, 0, -0.2], crown: crown(16, 5, 4.0) },
    { height: 7.4, lean: 1.6, azimuth: -0.6, base: [0.5, 0, 0.3], crown: crown(14, 5, 3.6) },
  ],
];
