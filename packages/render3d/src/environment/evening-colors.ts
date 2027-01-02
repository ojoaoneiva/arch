/**
 * Linear colours of the sky without the sun (M7.5, M11.8), for the live views' shader
 * (night-sky.ts) and for the photorealistic render's picture of the sky (photo-sky.ts).
 */
export type LinearRgb = readonly [number, number, number];

/** Night: overhead and at the horizon. */
export const NIGHT_ZENITH: LinearRgb = [0.006, 0.011, 0.03];
export const NIGHT_HORIZON: LinearRgb = [0.035, 0.045, 0.085];

/** Dusk, from overhead down, and its clouds. */
export const DUSK_HIGH: LinearRgb = [0.032, 0.062, 0.135];
export const DUSK_MIDDLE: LinearRgb = [0.1, 0.13, 0.205];
export const DUSK_BAND: LinearRgb = [0.25, 0.135, 0.14];
export const DUSK_CLOUD: LinearRgb = [0.062, 0.062, 0.1];
