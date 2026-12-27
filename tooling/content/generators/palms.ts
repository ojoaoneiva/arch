/**
 * Pinnate palms from leaf scans (M9): the coconut (ADR-064), the high plateau coconut palm
 * (Beccariophoenix alfredii) and the areca (Dypsis lutescens). One method, set per species.
 *
 * A frond is one card carrying a whole scanned frond, cut out by its alpha (leaf-card.ts): it
 * follows the rachis, arching under its weight, folded along it into an inverted V. Fronds leave
 * the crown around a golden-angle spiral (137.5°): the youngest upright, the oldest arching
 * down, the dry ones hanging against the trunk. The trunk is a tube with the bark scan tiled
 * round it, leaning more the higher it goes; under the crown, a short tube shows the leaf bases
 * (a strip of the dry frond's petiole, or the species' own leaf-base image).
 *
 * Metres, Y up (glTF).
 */
import { arc, card } from "./leaf-card.ts";
import type { AtlasRect } from "./frond-atlas.ts";
import { yellowed } from "./frond-atlas.ts";
import { add, builder, mul, random, tube, type Builder, type V3 } from "./mesh-builder.ts";
import { barkMaterial, bledAtlas, flat, leafMaterial, once, stripTube } from "./plant-kit.ts";
import type { MaterialSpec, PlantPart } from "./plant-document.ts";
import { packAtlas } from "./scan-atlas.ts";
import { leafScan, texture } from "./scan-load.ts";

const GOLDEN = (137.5 * Math.PI) / 180;
const ROWS = 14;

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

export interface PalmSpecies {
  /** Input folder and material prefix. */
  readonly name: string;
  readonly green: string;
  /** A yellowing frond: its own scan, or the green one tinted by this much. */
  readonly yellow: string | number;
  readonly dry: string;
  readonly trunk: string;
  /** The leaf bases under the crown: a tiling image, or a strip of the dry frond's petiole. */
  readonly bases?: string;
  /** Trunk radius from the base (t = 0) to the crown (1), metres. */
  readonly radius: (t: number) => number;
  /** Leaf-base tube: length and radius. */
  readonly crownBase: readonly [number, number];
  /** Card width over the scan's width at that length, green and dry. */
  readonly width: readonly [number, number];
  /** Sag of the youngest frond and how much more the oldest sags. */
  readonly sag: readonly [number, number];
  readonly nuts?: boolean;
}

interface Textures {
  readonly atlas: { pixels: ReturnType<typeof bledAtlas>; rects: readonly AtlasRect[] };
  readonly trunk: MaterialSpec;
  readonly bases: MaterialSpec | undefined;
}

const texturesOf = (s: PalmSpecies): (() => Promise<Textures>) =>
  once(async () => {
    const green = await leafScan(s.name, s.green);
    const yellow =
      typeof s.yellow === "number" ? yellowed(green, s.yellow) : await leafScan(s.name, s.yellow);
    const atlas = packAtlas([green, yellow, await leafScan(s.name, s.dry)], 2048);
    return {
      atlas: { pixels: bledAtlas(atlas.pixels), rects: atlas.rects },
      trunk: barkMaterial(`${s.name}-trunk`, await texture(s.name, s.trunk)),
      bases:
        s.bases === undefined
          ? undefined
          : barkMaterial(`${s.name}-bases`, await texture(s.name, s.bases), 4),
    };
  });

interface Ctx {
  readonly species: PalmSpecies;
  readonly rects: readonly AtlasRect[];
  readonly rnd: () => number;
}

const rect = (ctx: Ctx, i: number): AtlasRect => ctx.rects[i] ?? (ctx.rects[0] as AtlasRect);

const greenFronds = (b: Builder, crown: V3, spec: CrownSpec, ctx: Ctx): void => {
  const { rnd, species } = ctx;
  for (let i = 0; i < spec.green; i += 1) {
    const age = i / Math.max(1, spec.green - 1);
    const elevation = spec.rise[0] + (spec.rise[1] - spec.rise[0]) * age + 0.15 * (rnd() - 0.5);
    const length = spec.frondLength * (0.7 + 0.3 * Math.min(1, age * 1.6)) * (0.9 + 0.2 * rnd());
    const r = age > 0.75 && rnd() < 0.35 ? rect(ctx, 1) : rect(ctx, 0);
    const sag = species.sag[0] + species.sag[1] * age;
    const path = arc(crown, [i * GOLDEN + 0.3 * rnd(), elevation], { length, sag, rows: ROWS });
    card(b, path, {
      rect: r,
      width: length * r.aspect * species.width[0],
      fold: 0.85 + 0.3 * rnd(),
      roll: 0.25 * (rnd() - 0.5),
    });
  }
};

const dryFronds = (b: Builder, crown: V3, spec: CrownSpec, ctx: Ctx): void => {
  const { rnd } = ctx;
  const r = rect(ctx, 2);
  for (let i = 0; i < spec.dry; i += 1) {
    const length = spec.frondLength * (0.55 + 0.2 * rnd());
    const start = add(crown, [0, -0.15, 0]);
    const path = arc(start, [i * GOLDEN + 1.1 + 0.4 * rnd(), -1.25 - 0.2 * rnd()], {
      length,
      sag: 0.05,
      rows: ROWS,
    });
    card(b, path, {
      rect: r,
      width: length * r.aspect * ctx.species.width[1],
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

interface Builders {
  readonly trunk: Builder;
  readonly fronds: Builder;
  readonly bases: Builder;
  readonly nuts: Builder;
}

/** The leaf bases under the crown and, for the coconut, a bunch of nuts. */
const crownBase = (parts: Builders, top: V3, ctx: Ctx): void => {
  const [length, radius] = ctx.species.crownBase;
  const path = [add(top, [0, -length, 0]), add(top, [0, -length * 0.45, 0]), add(top, [0, 0.1, 0])];
  const r = (t: number): number => radius + radius * 0.6 * Math.sin(Math.PI * t);
  if (ctx.species.bases === undefined)
    stripTube(parts.fronds, path, r, {
      rect: { ...rect(ctx, 2), v0: rect(ctx, 2).v1 - 0.15 * (rect(ctx, 2).v1 - rect(ctx, 2).v0) },
      strip: 0.08,
      grain: { sides: 8, vRepeat: 0.8 },
    });
  else tube(parts.bases, path, r, { sides: 10, vRepeat: 0.6 });
  if (ctx.species.nuts !== true) return;
  for (let i = 0; i < 7; i += 1) {
    const a = i * GOLDEN;
    const c = add(top, [Math.cos(a) * 0.26, -0.35 - 0.1 * (i % 3), Math.sin(a) * 0.26]);
    tube(
      parts.nuts,
      [add(c, [0, -0.11, 0]), c, add(c, [0, 0.11, 0])],
      (t) => 0.12 * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))),
      { sides: 7, vRepeat: 0.3 },
    );
  }
};

const stem = (spec: StemSpec, seed: number, parts: Builders, ctx: Omit<Ctx, "rnd">): void => {
  const rnd = random(seed);
  const path = spine(spec, rnd);
  if (spec.height > 0.3) tube(parts.trunk, path, ctx.species.radius, { sides: 10, vRepeat: 0.7 });
  const top = path[path.length - 1] as V3;
  const own = { ...ctx, rnd };
  if (spec.height > 0.3) crownBase(parts, top, own);
  const crown = add(top, [0, 0.05, 0]);
  greenFronds(parts.fronds, crown, spec.crown, own);
  dryFronds(parts.fronds, crown, spec.crown, own);
};

/** A palm of one or more stems as plant parts (fronds, trunk, leaf bases, nuts). */
export const palm = (
  species: PalmSpecies,
): ((stems: readonly StemSpec[], seed: number) => Promise<PlantPart[]>) => {
  const load = texturesOf(species);
  return async (stems, seed) => {
    const tex = await load();
    const parts: Builders = {
      trunk: builder(),
      fronds: builder(),
      bases: builder(),
      nuts: builder(),
    };
    stems.forEach((s, i) => {
      stem(s, seed * 31 + i, parts, { species, rects: tex.atlas.rects });
    });
    const fronds = {
      ...leafMaterial(species.name, tex.atlas.pixels),
      name: `${species.name}-frond`,
    };
    return [
      { material: fronds, mesh: parts.fronds },
      { material: tex.trunk, mesh: parts.trunk },
      ...(tex.bases === undefined ? [] : [{ material: tex.bases, mesh: parts.bases }]),
      ...(species.nuts === true
        ? [
            {
              material: { name: species.name, color: flat([0.33, 0.36, 0.14]), roughness: 0.6 },
              mesh: parts.nuts,
            },
          ]
        : []),
    ];
  };
};

export const crown = (
  green: number,
  dry: number,
  frondLength: number,
  rise: readonly [number, number] = [0.95, -0.7],
): CrownSpec => ({
  green,
  dry,
  frondLength,
  rise,
});
