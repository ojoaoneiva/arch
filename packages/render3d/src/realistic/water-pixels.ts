/**
 * Ripples as an image (M11.13): a square of water that repeats without a seam, made of waves
 * whose lengths divide the square's side a whole number of times. Red and green hold the slope
 * of the surface along each axis (what bends the reflection), blue how bright the web of light is
 * under it: sunlight gathers below the crests of the waves, in thin lines.
 */
export const WATER_SIZE = 256;
/** How many of the longest waves cross the image. */
export const WAVES_ACROSS = 4;

interface Wave {
  readonly kx: number;
  readonly ky: number;
  readonly height: number;
  readonly phase: number;
}

/** A repeatable random number (0 to 1) for the n-th draw. */
const random = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const WAVES: readonly Wave[] = Array.from({ length: 28 }, (_, i) => {
  const length = WAVES_ACROSS * (1 + 2.2 * random(i * 3));
  const angle = 2 * Math.PI * random(i * 3 + 1);
  const [kx, ky] = [Math.round(length * Math.cos(angle)), Math.round(length * Math.sin(angle))];
  const k = Math.hypot(kx, ky) || 1;
  // The shorter the wave, the lower.
  return { kx, ky, height: 1 / k ** 1.2, phase: 2 * Math.PI * random(i * 3 + 2) };
}).filter(({ kx, ky }) => kx !== 0 || ky !== 0);

interface Ripple {
  readonly dx: number;
  readonly dy: number;
  /** How the surface curves: below zero at a crest. */
  readonly curve: number;
}

/** The surface at (u, v), each 0 to 1 across the image. */
export const rippleAt = (u: number, v: number): Ripple => {
  let [dx, dy, curve] = [0, 0, 0];
  for (const { kx, ky, height, phase } of WAVES) {
    const angle = 2 * Math.PI * (kx * u + ky * v) + phase;
    dx += height * kx * Math.cos(angle);
    dy += height * ky * Math.cos(angle);
    curve -= height * (kx * kx + ky * ky) * Math.sin(angle);
  }
  return { dx, dy, curve };
};

const byte = (value: number): number => Math.round(Math.min(1, Math.max(0, value)) * 255);

export const waterPixels = (size = WATER_SIZE): Uint8Array<ArrayBuffer> => {
  const ripples = Array.from({ length: size * size }, (_, i) =>
    rippleAt((i % size) / size, Math.floor(i / size) / size),
  );
  const slope = ripples.reduce((m, r) => Math.max(m, Math.abs(r.dx), Math.abs(r.dy)), 1e-9);
  const curve = ripples.reduce((m, r) => Math.max(m, Math.abs(r.curve)), 1e-9);
  const out = new Uint8Array(size * size * 4);
  ripples.forEach((r, i) => {
    const line = (1 - Math.abs(r.curve / curve)) ** 6;
    out.set([byte(0.5 + r.dx / slope / 2), byte(0.5 + r.dy / slope / 2), byte(line), 255], i * 4);
  });
  return out;
};
