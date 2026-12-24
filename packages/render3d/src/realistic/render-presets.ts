/**
 * Quality presets of the architectural render (M7.10) and the sampling behind them.
 *
 * A raster frame has hard edges (each pixel samples one point) and shadows as sharp as the
 * shadow map. Instead of blurring the picture, the render **accumulates** frames:
 * - each frame shifts the camera by less than a pixel (a Halton sequence spreads the shifts
 *   evenly), so averaging them is real antialiasing: an edge pixel ends up with the share of
 *   the pixel each side covers;
 * - each frame also moves the sun within its disc (golden-angle spiral), so the average shadow
 *   has a true penumbra: sharp at the contact, softer away from the object.
 * The more frames, the smoother; the presets trade time for quality.
 */
import { vec3, type Vec3 } from "@grafita/core";

export const RENDER_PRESETS = ["draft", "standard", "high", "ultra"] as const;
export type RenderPreset = (typeof RENDER_PRESETS)[number];

export interface PresetSettings {
  readonly width: number;
  readonly height: number;
  readonly shadowMap: number;
  /** Ambient occlusion and bloom. */
  readonly post: boolean;
  /** Frames averaged (antialiasing and soft shadows). */
  readonly frames: number;
  /** Drawn this many times larger and scaled down (one frame only needs it). */
  readonly supersample: number;
}

export const PRESETS: Readonly<Record<RenderPreset, PresetSettings>> = {
  draft: { width: 1200, height: 900, shadowMap: 2048, post: true, frames: 1, supersample: 2 },
  standard: { width: 1600, height: 1200, shadowMap: 4096, post: true, frames: 8, supersample: 1 },
  high: { width: 2400, height: 1800, shadowMap: 4096, post: true, frames: 16, supersample: 1 },
  ultra: { width: 3200, height: 2400, shadowMap: 8192, post: true, frames: 32, supersample: 1 },
};

/** The radical inverse of `index` in `base`: 0.5, 0.25, 0.75, 0.125… for base 2. */
export const halton = (index: number, base: number): number => {
  let result = 0;
  let fraction = 1 / base;
  for (let i = index; i > 0; i = Math.floor(i / base)) {
    result += fraction * (i % base);
    fraction /= base;
  }
  return result;
};

/** Sub-pixel shift of frame `i`, each axis in −0.5 to 0.5 (frame 0 is not shifted). */
export const pixelJitter = (i: number): { readonly x: number; readonly y: number } =>
  i === 0 ? { x: 0, y: 0 } : { x: halton(i, 2) - 0.5, y: halton(i, 3) - 0.5 };

/** The sun's angular radius used for the penumbra, radians (a little over the real 0.27°). */
export const SUN_RADIUS = (0.6 * Math.PI) / 180;

const cross = (a: Vec3, b: Vec3): Vec3 =>
  vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);

const unit = (v: Vec3): Vec3 => {
  const length = Math.hypot(v.x, v.y, v.z) || 1;
  return vec3(v.x / length, v.y / length, v.z / length);
};

/** Frame `i` of `count`: the direction towards a point of the sun's disc (frame 0: centre). */
export const sunSample = (direction: Vec3, i: number, count: number): Vec3 => {
  if (i === 0 || count <= 1) return direction;
  const d = unit(direction);
  const side = unit(cross(d, Math.abs(d.z) < 0.9 ? vec3(0, 0, 1) : vec3(1, 0, 0)));
  const up = cross(side, d);
  const r = Math.sqrt(i / count) * Math.tan(SUN_RADIUS);
  const a = i * 2.39996323;
  const [u, v] = [Math.cos(a) * r, Math.sin(a) * r];
  return unit(
    vec3(d.x + side.x * u + up.x * v, d.y + side.y * u + up.y * v, d.z + side.z * u + up.z * v),
  );
};

export interface FrameSum {
  /** Adds a frame's RGBA bytes into the running sum. */
  readonly add: (pixels: Uint8ClampedArray) => void;
  /** The average of the frames added, as RGBA bytes. */
  readonly average: () => Uint8ClampedArray<ArrayBuffer>;
}

/** A running sum of `length` RGBA bytes per frame, kept as floats so it never clips. */
export const frameSum = (length: number): FrameSum => {
  const sum = new Float32Array(length);
  let frames = 0;
  return {
    add: (pixels) => {
      for (let i = 0; i < length; i++) sum[i] = (sum[i] as number) + (pixels[i] ?? 0);
      frames++;
    },
    average: () => {
      const out = new Uint8ClampedArray(length);
      const n = Math.max(frames, 1);
      for (let i = 0; i < length; i++) out[i] = Math.round((sum[i] as number) / n);
      return out;
    },
  };
};
