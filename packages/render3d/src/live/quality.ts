/**
 * Quality of the live realistic view (M7.4): what each level draws, which level "auto" picks
 * for the machine, and the dynamic resolution that keeps navigation fluid.
 *
 * Dynamic resolution: while the camera moves, a frame slower than 33 ms (under 30 frames per
 * second) three times in a row lowers the drawing scale by 15 %, down to half; a long run of
 * quick frames raises it again. When the camera stops, the last frame is drawn at full scale,
 * so the still picture is always sharp.
 */
export const QUALITIES = ["auto", "low", "medium", "high"] as const;
export type Quality = (typeof QUALITIES)[number];

export interface QualityLevel {
  /** Upper bound of the device pixel ratio used. */
  readonly pixelRatio: number;
  readonly shadowMap: number;
  /** Ambient occlusion and bloom (the post-processing pipeline). */
  readonly post: boolean;
  /** Grass tufts per m² (0: none). */
  readonly grass: number;
  /** Lamps lit at once, and the spots among them with a shadow (M11.7). */
  readonly lights: {
    readonly count: number;
    readonly shadows: number;
    readonly shadowMap: number;
    readonly fuse: number;
  };
  /** Above 1 keeps the plants' closest levels of detail longer; below, steps down sooner. */
  readonly detail: number;
  /** How many pools and glazed planes mirror the scene, and how sharply (M11.9, M11.13). */
  readonly mirrors: {
    readonly count: number;
    readonly glass: number;
    readonly scale: number;
  };
}

/**
 * The most lamps with a shadow. Every shadow is one more picture read by every material, and a
 * GPU grants sixteen to each: with a surface's own maps, the sky, a mirror and the sun's shadow,
 * a material with more than this would not be drawn at all.
 */
export const MOST_SHADOWS = 6;

const LIGHTS = {
  low: { count: 40, shadows: 0, shadowMap: 512, fuse: 400 },
  medium: { count: 128, shadows: 2, shadowMap: 512, fuse: 400 },
  high: { count: 256, shadows: MOST_SHADOWS, shadowMap: 1024, fuse: 0 },
} as const;

const LEVELS: Readonly<Record<Exclude<Quality, "auto">, QualityLevel>> = {
  low: {
    pixelRatio: 1,
    shadowMap: 1024,
    post: false,
    grass: 0,
    lights: LIGHTS.low,
    detail: 0.25,
    mirrors: { count: 0, glass: 0, scale: 0 },
  },
  medium: {
    pixelRatio: 1.25,
    shadowMap: 2048,
    post: false,
    grass: 15,
    lights: LIGHTS.medium,
    detail: 0.4,
    mirrors: { count: 2, glass: 1, scale: 0.35 },
  },
  high: {
    pixelRatio: 2,
    shadowMap: 4096,
    post: true,
    grass: 40,
    lights: LIGHTS.high,
    detail: 1,
    mirrors: { count: 2, glass: 2, scale: 0.5 },
  },
};

export interface GpuInfo {
  /** WebGPU (true) or the WebGL 2 fallback. */
  readonly webgpu: boolean;
  readonly maxTextureSize: number;
  /** A GPU sharing the processor's memory (most laptops), as `integratedGpu` tells. */
  readonly integrated: boolean;
}

/**
 * Whether the GPU named by the browser (WebGPU adapter info, or the WebGL renderer string) is
 * integrated. Intel's are, except the Arc cards; AMD's "Radeon Graphics" with no model number
 * and Vega 3 to 11 are the processor's own. Unknown names count as discrete.
 */
export const integratedGpu = (vendor: string, description: string): boolean => {
  const name = `${vendor} ${description}`.toLowerCase();
  if (name.includes("intel")) return !name.includes("arc");
  return /radeon\(tm\) graphics|radeon graphics|vega \d\b/.test(name);
};

/**
 * "auto": high on a discrete GPU with WebGPU, medium on an integrated one or on WebGL 2 (the
 * ambient occlusion and bloom shaders take long to compile and draw there), low on small GPUs.
 */
export const autoQuality = (gpu: GpuInfo): Exclude<Quality, "auto"> => {
  if (gpu.maxTextureSize < 8192) return "low";
  return gpu.webgpu && !gpu.integrated ? "high" : "medium";
};

export const levelOf = (quality: Quality, gpu: GpuInfo): QualityLevel =>
  LEVELS[quality === "auto" ? autoQuality(gpu) : quality];

export interface Resolution {
  /** Multiplies the pixel ratio, 0.5 to 1. */
  readonly scale: number;
  readonly slow: number;
  readonly fast: number;
}

export const FULL_RESOLUTION: Resolution = { scale: 1, slow: 0, fast: 0 };
const SLOW_MS = 33;
const FAST_MS = 16;
const MIN_SCALE = 0.5;

/** The resolution after a frame that took `ms` while moving. */
export const nextResolution = (r: Resolution, ms: number): Resolution => {
  if (ms > SLOW_MS) {
    const slow = r.slow + 1;
    return slow >= 3
      ? { scale: Math.max(MIN_SCALE, r.scale * 0.85), slow: 0, fast: 0 }
      : { ...r, slow, fast: 0 };
  }
  if (ms < FAST_MS) {
    const fast = r.fast + 1;
    return fast >= 30
      ? { scale: Math.min(1, r.scale * 1.1), slow: 0, fast: 0 }
      : { ...r, fast, slow: 0 };
  }
  return { ...r, slow: 0, fast: 0 };
};
