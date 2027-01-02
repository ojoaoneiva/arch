/**
 * One side per face (M11.15). SketchUp paints the front and the back of every face apart, and
 * the parser gives each side as triangles of its own: twice the mesh, and two colours at the
 * same place that fight for every pixel. The app draws both sides of a triangle, so one is
 * enough: the front's, unless only the back was painted.
 */
import { triples, type MeshGroup } from "@grafita/core";

/** SketchUp's own colours for a side nobody painted. */
const UNPAINTED: ReadonlySet<string> = new Set(["255,255,255", "164,178,187", "200,200,200"]);
const unpainted = (g: MeshGroup): boolean => UNPAINTED.has(g.color.join(","));

/** Corners closer than a tenth of a millimetre are one; cells repeat after 13 m. */
const CELL = 0.1;
const SPAN = 2 ** 17;
const cell = (v: number): number => ((Math.round(v / CELL) % SPAN) + SPAN) % SPAN;

/** A number for each distinct corner, across the groups. */
const cornerIds = () => {
  const ids = new Map<number, number>();
  return ({ positions: p }: MeshGroup, index: number): number => {
    const i = index * 3;
    const key = (cell(p[i] ?? 0) * SPAN + cell(p[i + 1] ?? 0)) * SPAN + cell(p[i + 2] ?? 0);
    const found = ids.get(key) ?? ids.size;
    ids.set(key, found);
    return found;
  };
};

/** More corners than any accepted mesh has. */
const MANY = 2 ** 21;

/** Remembers the faces seen, whichever way their corners turn; whether this one is new. */
const faces = () => {
  const seen = new Map<number, number[]>();
  return (corners: readonly number[]): boolean => {
    const [a = 0, b = 0, c = 0] = [...corners].sort((x, y) => x - y);
    const key = a * MANY + b;
    const thirds = seen.get(key);
    if (thirds?.includes(c) === true) return false;
    if (thirds === undefined) seen.set(key, [c]);
    else thirds.push(c);
    return true;
  };
};

/** The groups with each face once; a group left with none goes. Keeps the groups' order. */
export const withoutBacks = (groups: readonly MeshGroup[]): readonly MeshGroup[] => {
  const idOf = cornerIds();
  const isNew = faces();
  const kept = new Map<MeshGroup, number[]>();
  // The painted groups choose first.
  const order = [...groups.filter((g) => !unpainted(g)), ...groups.filter(unpainted)];
  for (const group of order) {
    const own = triples(group.indices).filter((face) => isNew(face.map((i) => idOf(group, i))));
    kept.set(group, own.flat());
  }
  return groups.flatMap((g) => {
    const indices = kept.get(g) ?? [];
    return indices.length === 0 ? [] : [packed(g, indices)];
  });
};

/** Only the corners its triangles use. */
const packed = (group: MeshGroup, indices: readonly number[]): MeshGroup => {
  if (indices.length === group.indices.length) return group;
  const places = new Map<number, number>();
  const positions: number[] = [];
  const renumbered = indices.map((index) => {
    const found = places.get(index);
    if (found !== undefined) return found;
    const next = places.size;
    places.set(index, next);
    const i = index * 3;
    positions.push(
      group.positions[i] ?? 0,
      group.positions[i + 1] ?? 0,
      group.positions[i + 2] ?? 0,
    );
    return next;
  });
  return { color: group.color, positions, indices: renumbered };
};
