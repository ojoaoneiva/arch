/**
 * Writes the model's 3D as a SketchUp 2021+ file (M4.11), behind OpenSKP (version pinned,
 * ADR-040). One group and one material per category; every triangle becomes a face with soft
 * edges, so flat walls do not show their diagonals. Runs in the worker, like the reader.
 *
 * SketchUp stores inches with Z up: millimetres are divided by 25.4, axes kept.
 */
import { createVff } from "openskp";
import type { SkpExport, SkpExportGroup } from "./skp-types.ts";

const INCH = 25.4;

type Point3 = [number, number, number];

const pointOf = (positions: readonly number[], index: number): Point3 => [
  (positions[index * 3] ?? 0) / INCH,
  (positions[index * 3 + 1] ?? 0) / INCH,
  (positions[index * 3 + 2] ?? 0) / INCH,
];

/** Twice the triangle's area, squared: zero for the slivers SketchUp refuses as faces. */
type Face = readonly [Point3, Point3, Point3];

const minus = (p: Point3, q: Point3): Point3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];

const degenerate = ([a, b, c]: Face): boolean => {
  const u = minus(b, a);
  const v = minus(c, a);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  return n.reduce((sum, value) => sum + value * value, 0) < 1e-12;
};

const facesOf = (group: SkpExportGroup): Face[] => {
  const faces: Face[] = [];
  const at = (i: number): Point3 => pointOf(group.positions, group.indices[i] ?? 0);
  for (let i = 0; i + 2 < group.indices.length; i += 3) {
    const face: Face = [at(i), at(i + 1), at(i + 2)];
    if (!degenerate(face)) faces.push(face);
  }
  return faces;
};

export const writeSkp = (data: SkpExport): Uint8Array => {
  const file = createVff();
  for (const group of data.groups) {
    const material = file.addMaterial(group.name, [...group.color]);
    file.addGroup(group.name, (g) => {
      for (const face of facesOf(group)) {
        try {
          g.addFace(face, { material, softEdges: true, smoothEdges: true });
        } catch {
          // A face SketchUp would not accept (colinear after rounding) is left out.
        }
      }
    });
  }
  return file.toBytes();
};
