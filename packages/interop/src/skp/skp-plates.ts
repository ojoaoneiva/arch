/**
 * Blocks published by makers bring a flat picture beside the furniture: its name, a backdrop
 * (M11.15). It is one rectangle, outside the piece, and keeping it would move the piece's
 * centre and widen its footprint in plan. A flat face inside the piece (a table's top, a
 * mirror) stays.
 */
import type { MeshGroup } from "@grafita/core";

type Box = readonly { readonly min: number; readonly max: number }[];

const boxOf = (groups: readonly MeshGroup[]): Box =>
  [0, 1, 2].map((axis) => {
    let [min, max] = [Infinity, -Infinity];
    for (const { positions } of groups)
      for (let i = axis; i < positions.length; i += 3) {
        min = Math.min(min, positions[i] ?? 0);
        max = Math.max(max, positions[i] ?? 0);
      }
    return { min, max };
  });

/** A piece has many faces; below this the block may be just a few plates itself (a rug). */
const PIECE = 300 * 3;
/** Flat in one axis, and this far out of the piece in another, as a share of its own size. */
const FLAT = 1;
const OUT = 0.25;

const beside = (plate: Box, piece: Box): boolean =>
  plate.some(({ min, max }) => max - min < FLAT) &&
  plate.some(({ min, max }, axis) => {
    const of = piece[axis] ?? { min: 0, max: 0 };
    const out = Math.max(of.min - min, 0) + Math.max(max - of.max, 0);
    return out > Math.max((max - min) * OUT, 50);
  });

/** The groups without the single rectangles that stand beside the piece. */
export const withoutPlates = (groups: readonly MeshGroup[]): readonly MeshGroup[] => {
  const rest = groups.filter((g) => g.indices.length > 6);
  if (rest.reduce((n, g) => n + g.indices.length, 0) < PIECE) return groups;
  const piece = boxOf(rest);
  return groups.filter((g) => g.indices.length > 6 || !beside(boxOf([g]), piece));
};
