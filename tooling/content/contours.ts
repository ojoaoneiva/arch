/**
 * From a picture to polygons (M10.26): the outline of where a smooth field passes a level.
 *
 * Each square of four neighbouring pixels is crossed by the outline when some of its corners
 * lie above the level and some below; where exactly, comes from the two corners' values, so
 * the outline is smooth and not made of pixel steps (marching squares). The crossings join
 * into closed rings, which are then simplified: a point nearer than a tolerance to the line
 * between its kept neighbours is dropped (Douglas–Peucker).
 */
export interface Field {
  readonly width: number;
  readonly height: number;
  readonly values: Float32Array;
}

export type Pt = readonly [number, number];
export type Ring = readonly Pt[];

/** A box blur run three times each way: close to a Gaussian, at the same cost for any radius. */
export const blurred = (field: Field, radius: number): Field => {
  if (radius < 1) return field;
  const { width, height } = field;
  const pass = (
    from: Float32Array,
    count: number,
    length: number,
    at: (l: number, i: number) => number,
  ) => {
    const out = new Float32Array(from.length);
    for (let l = 0; l < count; l += 1) {
      let sum = 0;
      const value = (i: number): number => (i < 0 || i >= length ? 0 : (from[at(l, i)] ?? 0));
      for (let i = -radius; i <= radius; i += 1) sum += value(i);
      for (let i = 0; i < length; i += 1) {
        out[at(l, i)] = sum / (2 * radius + 1);
        sum += value(i + radius + 1) - value(i - radius);
      }
    }
    return out;
  };
  let { values } = field;
  for (let n = 0; n < 3; n += 1) {
    values = pass(values, height, width, (l, i) => l * width + i);
    values = pass(values, width, height, (l, i) => i * width + l);
  }
  return { width, height, values };
};

/** The four sides of a cell, by the corners each joins. */
const SIDES = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
] as const;

/** Which sides the outline joins, by which corners are inside (bit k: corner k). */
const JOINS: readonly (readonly (readonly [number, number])[])[] = [
  [],
  [[3, 0]],
  [[0, 1]],
  [[3, 1]],
  [[1, 2]],
  [
    [3, 0],
    [1, 2],
  ],
  [[0, 2]],
  [[3, 2]],
  [[2, 3]],
  [[2, 0]],
  [
    [0, 1],
    [2, 3],
  ],
  [[2, 1]],
  [[1, 3]],
  [[1, 0]],
  [[0, 3]],
  [],
];

interface Step {
  readonly to: string;
  readonly point: Pt;
}

/** The outline pieces of every cell, each from one cell side to another. */
const pieces = (field: Field, level: number): Map<string, Step> => {
  const { width, height, values } = field;
  const value = (x: number, y: number): number =>
    x < 0 || y < 0 || x >= width || y >= height ? 0 : (values[y * width + x] ?? 0);
  const out = new Map<string, Step>();
  for (let y = -1; y < height; y += 1)
    for (let x = -1; x < width; x += 1) {
      const corners = [
        [x, y],
        [x + 1, y],
        [x + 1, y + 1],
        [x, y + 1],
      ] as const;
      const v = corners.map(([cx, cy]) => value(cx, cy) - level);
      const inside = v.reduce((bits, d, k) => bits + (d > 0 ? 1 << k : 0), 0);
      const side = (k: number): { key: string; point: Pt } => {
        const [i, j] = SIDES[k] as readonly [number, number];
        const [a, b] = [corners[i] as Pt, corners[j] as Pt];
        const [va, vb] = [v[i] as number, v[j] as number];
        const t = va / (va - vb);
        const point: Pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const upright = a[0] === b[0];
        const key = `${upright ? "v" : "h"}${String(Math.min(a[0], b[0]))}:${String(Math.min(a[1], b[1]))}`;
        return { key, point };
      };
      for (const [from, to] of JOINS[inside] ?? []) {
        const [a, b] = [side(from), side(to)];
        out.set(a.key, { to: b.key, point: a.point });
      }
    }
  return out;
};

/** The closed rings around what lies above `level`. */
export const contours = (field: Field, level: number): Ring[] => {
  const left = pieces(field, level);
  const rings: Ring[] = [];
  for (const start of [...left.keys()]) {
    const ring: Pt[] = [];
    let key = start;
    for (let step = left.get(key); step !== undefined; step = left.get(key)) {
      ring.push(step.point);
      left.delete(key);
      key = step.to;
    }
    if (ring.length >= 3) rings.push(ring);
  }
  return rings;
};

export const signedArea = (ring: Ring): number =>
  ring.reduce((sum, [x, y], i) => {
    const [u, v] = ring[(i + 1) % ring.length] as Pt;
    return sum + (x * v - u * y) / 2;
  }, 0);

export const inside = ([x, y]: Pt, ring: Ring): boolean =>
  ring.reduce((odd, [ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length] as Pt;
    const crosses = ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay);
    return crosses ? !odd : odd;
  }, false);

const offLine = ([x, y]: Pt, [ax, ay]: Pt, [bx, by]: Pt): number => {
  const length = Math.hypot(bx - ax, by - ay);
  if (length < 1e-9) return Math.hypot(x - ax, y - ay);
  return Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length;
};

const reduced = (line: Ring, tolerance: number): Ring => {
  const [first, last] = [line[0] as Pt, line.at(-1) as Pt];
  let [far, at] = [0, 0];
  line.forEach((p, i) => {
    const d = i === 0 || i === line.length - 1 ? 0 : offLine(p, first, last);
    if (d > far) [far, at] = [d, i];
  });
  if (far <= tolerance) return [first, last];
  return [
    ...reduced(line.slice(0, at + 1), tolerance).slice(0, -1),
    ...reduced(line.slice(at), tolerance),
  ];
};

/** A ring with fewer points, none of the dropped ones further than `tolerance` from it. */
export const simplified = (ring: Ring, tolerance: number): Ring => {
  const [x0, y0] = ring[0] as Pt;
  // Split at the point furthest from the first, so that both halves have two true ends.
  const half = ring.reduce((best, [x, y], i) => {
    const [bx, by] = ring[best] as Pt;
    return Math.hypot(x - x0, y - y0) > Math.hypot(bx - x0, by - y0) ? i : best;
  }, 0);
  const closed = [...ring, ring[0] as Pt];
  return [
    ...reduced(closed.slice(0, half + 1), tolerance).slice(0, -1),
    ...reduced(closed.slice(half), tolerance).slice(0, -1),
  ];
};
