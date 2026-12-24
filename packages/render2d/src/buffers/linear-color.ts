/**
 * Theme colours are written as on screen (sRGB, like the design's hex values). Three.js takes
 * vertex colours as linear light and encodes them to sRGB on output, which lifted the wall's
 * #494949 to about #919191 (M5B.8). The buffers are converted to linear once, before upload.
 */
const toLinear = (c: number): number =>
  c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

/** A copy of the sRGB colour array in linear light. */
export const linearColors = (srgb: Float32Array): Float32Array => srgb.map(toLinear);
