/**
 * Procedural PBR textures of the realistic render (M5C.18, ADR-059): generated on the machine,
 * so there is no image to license, download or ship. Each surface gets a colour map, a
 * roughness map and a normal map from one height field:
 *
 * - the height field is fractal noise: several octaves of smooth value noise, each twice as fine
 *   and half as strong, like grain inside grain. Wood stretches it along the boards; tiles and
 *   boards cut it with darker, lower joints;
 * - the colour mixes two greys by the height (the material's colour multiplies it later, so a
 *   library finish keeps its colour); pores and grain read darker;
 * - the roughness follows the height too: the worn tops shine a little more;
 * - the normal map stores the slope of the height (finite differences between neighbours). The
 *   renderer bends the light by it, so the surface looks rough without more triangles.
 *
 * Everything here is plain numbers (tested without a GPU); gpu/surface-maps.ts puts the pixels
 * on canvases. Textures tile: the noise wraps at the edges.
 */

export interface Joints {
  /** Rows across the texture (y). */
  readonly across: number;
  /** Pieces along a row (x); fewer than rows makes long boards, laid with shifted joints. */
  readonly along: number;
  /** Joint width, as a fraction of a piece. */
  readonly width: number;
}

export interface SurfaceRecipe {
  /** Two grey levels (0 to 255), dark and light, mixed by the height. */
  readonly tones: readonly [number, number];
  /** Roughness from the low to the high parts (0 mirror, 1 matte). */
  readonly roughness: readonly [number, number];
  /** Strength of the bumps in the normal map. */
  readonly bump: number;
  /** Noise cells across the texture (more cells, finer grain). */
  readonly grain: number;
  /** Stretch of the noise along x (wood grain); 1 keeps it round. */
  readonly stretch: number;
  readonly joints?: Joints;
  /** Pressed pearls in a row across the texture (foam), instead of the noise. */
  readonly pearls?: number;
  /** Flutes across the texture (fluted card), standing on a wall. */
  readonly ribs?: number;
  /** Metres of surface one texture covers. */
  readonly size: number;
  readonly metalness?: number;
}

/** Texels per side. */
export const TEXTURE_SIZE = 256;

/** A hash of a lattice point in [0, 1): the same input always gives the same value. */
const hash = (x: number, y: number, seed: number): number => {
  const h = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43_758.5453;
  return h - Math.floor(h);
};

const wrap = (i: number, period: number): number => ((i % period) + period) % period;

/** Smooth value noise in [0, 1] that tiles every `period` cells (columns and rows). */
export const valueNoise = (
  x: number,
  y: number,
  period: readonly [number, number],
  seed: number,
): number => {
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - x0, y - y0];
  // Smoothstep weights: no crease where two cells meet.
  const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
  const at = (i: number, j: number): number => hash(wrap(i, period[0]), wrap(j, period[1]), seed);
  const top = at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u;
  const bottom = at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u;
  return top * (1 - v) + bottom * v;
};

const OCTAVES = 4;
/** 1/2 + 1/4 + 1/8 + 1/16: the sum of the octave weights, so the result stays in [0, 1]. */
const WEIGHTS = 0.9375;

/**
 * Fractal noise in [0, 1] at a point of the unit square, with `cells` columns and rows of noise
 * in the coarsest octave (fewer columns stretch it along x).
 */
export const fractal = (
  x: number,
  y: number,
  cells: readonly [number, number],
  seed: number,
): number => {
  let sum = 0;
  for (let octave = 0; octave < OCTAVES; octave += 1) {
    const f = 2 ** octave;
    const period = [cells[0] * f, cells[1] * f] as const;
    sum += valueNoise(x * period[0], y * period[1], period, seed + octave) / 2 ** (octave + 1);
  }
  return sum / WEIGHTS;
};

/** 0 in a joint, 1 on a piece. Boards shift every other row by half a board. */
export const jointMask = (x: number, y: number, joints: Joints): number => {
  const row = Math.floor(y * joints.across);
  const shift = joints.along < joints.across ? (row % 2) * 0.5 : 0;
  const gx = (x * joints.along + shift) % 1;
  const gy = (y * joints.across) % 1;
  return gx < joints.width || gy < joints.width ? 0 : 1;
};

/**
 * Pressed foam: every cell of a grid holds a pearl at a random spot, and a point belongs to the
 * nearest (a Voronoi tiling). Each pearl is domed, a little higher or lower than its
 * neighbours, with a crease where two meet.
 */
export const pearlHeight = (x: number, y: number, count: number, seed: number): number => {
  const [px, py] = [x * count, y * count];
  const [cx, cy] = [Math.floor(px), Math.floor(py)];
  let [first, second, own] = [Infinity, Infinity, 0];
  for (let k = 0; k < 9; k += 1) {
    const [i, j] = [cx + (k % 3) - 1, cy + Math.floor(k / 3) - 1];
    const [wi, wj] = [wrap(i, count), wrap(j, count)];
    const at = [i + 0.15 + 0.7 * hash(wi, wj, seed), j + 0.15 + 0.7 * hash(wi, wj, seed + 9)];
    const d = Math.hypot(px - (at[0] ?? 0), py - (at[1] ?? 0));
    if (d < first) [first, second, own] = [d, first, hash(wi, wj, seed + 5)];
    else second = Math.min(second, d);
  }
  const crease = Math.min(1, (second - first) * 4);
  return (0.35 + 0.65 * crease) * (0.72 + 0.28 * own) * (1 - 0.25 * Math.min(1, first));
};

/** The rounded top of a flute, 0 in the groove between two. */
const ribHeight = (x: number, ribs: number): number =>
  Math.sqrt(Math.sin(Math.PI * ((x * ribs) % 1)));

const pointHeight = (recipe: SurfaceRecipe, x: number, y: number, seed: number): number => {
  if (recipe.pearls !== undefined) return pearlHeight(x, y, recipe.pearls, seed);
  // Wood: fewer noise columns than rows, so the blobs become long streaks along x.
  const cells = [Math.max(1, Math.round(recipe.grain / recipe.stretch)), recipe.grain] as const;
  const h = fractal(x, y, cells, seed);
  if (recipe.ribs !== undefined) return ribHeight(x, recipe.ribs) * (0.85 + 0.15 * h);
  return recipe.joints === undefined ? h : h * (0.3 + 0.7 * jointMask(x, y, recipe.joints));
};

/** The height field of a recipe, TEXTURE_SIZE² values in [0, 1], row by row. */
export const heightField = (recipe: SurfaceRecipe, seed = 1): Float32Array => {
  const n = TEXTURE_SIZE;
  const field = new Float32Array(n * n);
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      field[j * n + i] = pointHeight(recipe, i / n, j / n, seed);
    }
  }
  return field;
};

/** The colour texels (RGBA): two greys mixed by the height. */
export const colorPixels = (field: Float32Array, recipe: SurfaceRecipe): Uint8ClampedArray => {
  const data = new Uint8ClampedArray(field.length * 4);
  const [dark, light] = recipe.tones;
  field.forEach((h, k) => {
    const v = dark + (light - dark) * h;
    data.set([v, v, v, 255], k * 4);
  });
  return data;
};

/**
 * The roughness texels: three.js reads roughness from the green channel (and metalness from
 * blue, which stays 0 here).
 */
export const roughnessPixels = (field: Float32Array, recipe: SurfaceRecipe): Uint8ClampedArray => {
  const data = new Uint8ClampedArray(field.length * 4);
  const [low, high] = recipe.roughness;
  field.forEach((h, k) => {
    const v = 255 * (high + (low - high) * h);
    data.set([v, v, 0, 255], k * 4);
  });
  return data;
};

/** The slope of the height at a texel (x and y), wrapping at the edges. */
export const slopeAt = (field: Float32Array, i: number, j: number): readonly [number, number] => {
  const n = TEXTURE_SIZE;
  const at = (x: number, y: number): number => field[wrap(y, n) * n + wrap(x, n)] as number;
  return [(at(i + 1, j) - at(i - 1, j)) / 2, (at(i, j + 1) - at(i, j - 1)) / 2];
};

/**
 * The normal-map texels: the surface normal tilted against the slope, from [-1, 1] to [0, 255]
 * (a flat texel is the familiar light blue 128, 128, 255).
 */
export const normalPixels = (field: Float32Array, recipe: SurfaceRecipe): Uint8ClampedArray => {
  const n = TEXTURE_SIZE;
  const data = new Uint8ClampedArray(field.length * 4);
  const strength = recipe.bump * n * 0.05;
  for (let k = 0; k < field.length; k += 1) {
    const [dx, dy] = slopeAt(field, k % n, Math.floor(k / n));
    const [nx, ny] = [-dx * strength, -dy * strength];
    const length = Math.hypot(nx, ny, 1);
    data.set([to255(nx / length), to255(ny / length), to255(1 / length), 255], k * 4);
  }
  return data;
};

const to255 = (unit: number): number => Math.round(unit * 127.5 + 127.5);
