/**
 * Fewer triangles for a block with too many (M11.15): a cushion modelled stitch by stitch has
 * millions, and nobody sees them from a metre away. Space is cut in small cubes and every
 * corner takes the place of the first one found in its cube (vertex clustering): triangles
 * whose corners share a cube collapse and go, and what is larger than a cube keeps its shape.
 * It needs no neighbours, so it works on the loose, repeated faces of a SketchUp file.
 */

/** Cubes along each axis before they repeat (half a kilometre of 4 mm ones). */
const SPAN = 2 ** 17;
const wrapped = (v: number): number => ((v % SPAN) + SPAN) % SPAN;

export interface Triangles {
  readonly positions: readonly number[];
  readonly indices: readonly number[];
}

/** The mesh with its corners joined by cubes of `cell` millimetres. */
export const clustered = ({ positions, indices }: Triangles, cell: number): Triangles => {
  const kept = new Map<number, number>();
  const out = { positions: [] as number[], indices: [] as number[] };
  const at = (index: number): number => {
    const i = index * 3;
    const [x, y, z] = [positions[i] ?? 0, positions[i + 1] ?? 0, positions[i + 2] ?? 0];
    const [a, b, c] = [x, y, z].map((v) => wrapped(Math.floor(v / cell))) as [
      number,
      number,
      number,
    ];
    const key = (a * SPAN + b) * SPAN + c;
    const found = kept.get(key);
    if (found !== undefined) return found;
    const next = out.positions.length / 3;
    kept.set(key, next);
    out.positions.push(x, y, z);
    return next;
  };
  for (let t = 0; t + 2 < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => at(indices[t + k] ?? 0)) as [number, number, number];
    if (a !== b && b !== c && c !== a) out.indices.push(a, b, c);
  }
  return out;
};
