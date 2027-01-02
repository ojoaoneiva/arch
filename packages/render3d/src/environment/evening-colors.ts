/**
 * Linear colours of the sky without the sun (M7.5, M11.8), for the live views' shader
 * (night-sky.ts) and for the photorealistic render's picture of the sky (photo-sky.ts).
 */
export type LinearRgb = readonly [number, number, number];

/** Night: overhead and at the horizon. */
export const NIGHT_ZENITH: LinearRgb = [0.006, 0.011, 0.03];
export const NIGHT_HORIZON: LinearRgb = [0.035, 0.045, 0.085];

/** Dusk, from overhead down, and its clouds. */
export const DUSK_HIGH: LinearRgb = [0.04, 0.078, 0.15];
export const DUSK_MIDDLE: LinearRgb = [0.11, 0.155, 0.23];
export const DUSK_BAND: LinearRgb = [0.235, 0.155, 0.155];
export const DUSK_CLOUD: LinearRgb = [0.075, 0.085, 0.12];
