/**
 * The library's models in the realistic views (M8, ADR-062), as plain numbers: where each copy
 * stands, how plants vary, and which level of detail each copy draws.
 *
 * - Variation: a plant's seed picks its size within the catalog's range, an extra turn (the
 *   golden angle, about 137.5°, so neighbours never face alike) and a slight shift of hue and
 *   brightness, so a row of the same palm reads as a row of palms, not of copies.
 * - Level of detail: a copy's height seen from the camera, as a share of the distance, picks
 *   the closest level while it fills the view, then a quarter and a sixteenth of its triangles
 *   as it shrinks. The steps have a little hysteresis-free margin set by `bias` (the live view
 *   on a weak GPU steps down sooner).
 *
 * Scene frame: metres, Y up (realistic-geometry.ts). A model's front is its own +z (glTF),
 * which is the plan's −y; a mirror flips it across the local x axis (plan), z in the scene.
 */
import type { CatalogModel } from "@grafita/content";
import type { LibraryPlacement } from "@grafita/views";
import { METRES_PER_MM, toScene } from "../realistic/realistic-geometry.ts";

export interface InstanceTransform {
  readonly position: readonly [number, number, number];
  /** About the scene's vertical. */
  readonly turn: number;
  readonly scale: readonly [number, number, number];
  /** Multiplies the model's colours (1, 1, 1 when the model does not vary). */
  readonly tint: readonly [number, number, number];
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Three pseudo-random numbers in [0, 1) from a seed: the same plant every time. */
export const seeded = (seed: number): readonly [number, number, number] => {
  const at = (i: number): number => {
    const x = Math.sin(seed * 12.9898 + i * 78.233) * 43_758.5453;
    return x - Math.floor(x);
  };
  return [at(1), at(2), at(3)];
};

type Vary = CatalogModel["vary"];

const tintOf = (vary: Vary, r: number): readonly [number, number, number] => {
  if (vary === undefined) return [1, 1, 1];
  const shift = (r - 0.5) * 2 * vary.hue;
  // Warmer or cooler green, a little lighter or darker.
  const light = 1 + shift * 0.8;
  return [light * (1 + shift), light, light * (1 - shift)];
};

export const instanceOf = (p: LibraryPlacement, vary: Vary): InstanceTransform => {
  const [a, b, c] = seeded(p.seed);
  const k = vary === undefined ? 1 : vary.scale[0] + (vary.scale[1] - vary.scale[0]) * a;
  const s = p.scale * k;
  const extra = vary === undefined ? 0 : p.seed * GOLDEN_ANGLE + (b - 0.5) * 0.3;
  return {
    position: toScene(p.base),
    turn: p.rotation + extra,
    scale: [s, s, p.mirrored ? -s : s],
    tint: tintOf(vary, c),
  };
};

/** The level of detail (0 closest) of a copy `height` metres tall seen from `distance` metres. */
export const lodOf = (height: number, distance: number, bias = 1): 0 | 1 | 2 => {
  const share = height / Math.max(distance, 0.01);
  if (share > 0.1 / bias) return 0;
  if (share > 0.03 / bias) return 1;
  return 2;
};

/** The most detail an authored plant keeps in the live view (a 10 m tree steps down at 40 m). */
const AUTHORED_DETAIL = 0.4;

/**
 * The bias of one model: authored middle levels hold up close, so the live view steps down to
 * them sooner and hundreds of trees stay light. Renders (a bias above 1) keep every detail.
 */
export const biasOf = (bias: number, authored: boolean): number =>
  authored && bias <= 1 ? Math.min(bias, AUTHORED_DETAIL) : bias;

/** Each copy's level of detail from an eye (scene metres). */
export const lodsFrom = (
  eye: readonly [number, number, number],
  copies: readonly {
    readonly position: readonly [number, number, number];
    readonly height: number;
  }[],
  bias = 1,
): (0 | 1 | 2)[] =>
  copies.map((c) =>
    lodOf(
      c.height,
      Math.hypot(
        c.position[0] - eye[0],
        c.position[1] + c.height / 2 - eye[1],
        c.position[2] - eye[2],
      ),
      bias,
    ),
  );

/** A placement's height in metres, at its scale (the catalog's variant, or an import's). */
export const heightOf = (
  p: LibraryPlacement,
  entry: CatalogModel | undefined,
  own = 1000,
): number => {
  const variant = entry?.variants[Math.min(p.variant, entry.variants.length - 1)];
  return (variant?.size[2] ?? own) * METRES_PER_MM * p.scale;
};

/**
 * Copies of one model's variant: drawn together, as instances. Mirrored copies form their own
 * group: a mirror turns triangles inside out, and the GPU flips their facing per mesh, not per
 * instance, so that group's mesh carries the mirror and its instances do not.
 */
export interface ModelGroup {
  readonly key: string;
  readonly model: string;
  readonly variant: number;
  readonly mirrored: boolean;
  readonly placements: readonly LibraryPlacement[];
}

export const groupPlacements = (
  placements: readonly LibraryPlacement[],
  variantsOf: (model: string) => number,
): ModelGroup[] => {
  const groups = new Map<string, ModelGroup & { placements: LibraryPlacement[] }>();
  for (const p of placements) {
    const variant = Math.min(p.variant, Math.max(0, variantsOf(p.model) - 1));
    const key = `${p.model}#${String(variant)}${p.mirrored ? "m" : ""}`;
    const group = groups.get(key) ?? {
      key,
      model: p.model,
      variant,
      mirrored: p.mirrored,
      placements: [],
    };
    group.placements.push(p);
    groups.set(key, group);
  }
  return [...groups.values()];
};

/** The groups nearest to the eye first (progressive loading: what is close shows first). */
export const nearestFirst = (
  groups: readonly ModelGroup[],
  eye: readonly [number, number, number],
): ModelGroup[] => {
  const distance = (g: ModelGroup): number =>
    Math.min(
      ...g.placements.map((p) => {
        const [x, y, z] = toScene(p.base);
        return Math.hypot(x - eye[0], y - eye[1], z - eye[2]);
      }),
    );
  return [...groups].sort((a, b) => distance(a) - distance(b));
};
