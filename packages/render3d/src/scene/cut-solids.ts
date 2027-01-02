/**
 * Solids really cut by a plane (M11.1): the live view, the renders and their black cut faces.
 *
 * Geometry note: each triangle that crosses the plane is divided at the points where its edges
 * meet it (the share of the edge is the ratio of the distances to the plane), and the piece on
 * the kept side stays. Every crossed triangle also leaves one segment on the plane; chained,
 * the segments of a closed solid draw the outline of the cut. Those outlines are filled, an
 * outline inside another being its hole, which gives the black face.
 */
import { pointInRing, signedArea, triangulate, type Mesh } from "@grafita/geometry";
import type { Vec2, Vec3 } from "@grafita/core";
import { chainRings, type Segment, type Solid } from "@grafita/views";
import type { CutPlane } from "./cut-plane.ts";

/** The colour of the cut faces beside the realistic materials. */
export const CUT_BLACK: readonly [number, number, number] = [0.02, 0.02, 0.02];
/** The cut faces stand this far inside the removed side, so nothing fights with them (mm). */
const LIFT = 0.5;

const distance = ({ normal: n, constant }: CutPlane, p: Vec3): number =>
  n.x * p.x + n.y * p.y + n.z * p.z + constant;

const between = (a: Vec3, b: Vec3, t: number): Vec3 => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  z: a.z + (b.z - a.z) * t,
});

/** Two directions on the plane, and back: a drawing's x and y for points of the plane. */
interface Frame {
  readonly flat: (p: Vec3) => Vec2;
  readonly solid: (p: Vec2) => Vec3;
}

const frameOf = ({ normal: n, constant }: CutPlane): Frame => {
  const [u, v]: readonly [Vec3, Vec3] =
    Math.abs(n.z) > 0.5
      ? [
          { x: 1, y: 0, z: 0 },
          { x: 0, y: Math.sign(n.z), z: 0 },
        ]
      : [
          { x: -n.y, y: n.x, z: 0 },
          { x: 0, y: 0, z: 1 },
        ];
  const off = -constant - LIFT;
  return {
    flat: (p) => ({ x: p.x * u.x + p.y * u.y + p.z * u.z, y: p.x * v.x + p.y * v.y + p.z * v.z }),
    solid: (p) => ({
      x: u.x * p.x + v.x * p.y + n.x * off,
      y: u.y * p.x + v.y * p.y + n.y * off,
      z: u.z * p.x + v.z * p.y + n.z * off,
    }),
  };
};

const vertex = ({ positions: p }: Mesh, i: number): Vec3 => ({
  x: p[i * 3] ?? 0,
  y: p[i * 3 + 1] ?? 0,
  z: p[i * 3 + 2] ?? 0,
});

/** The kept side of a triangle, and where it crosses the plane. */
const cutTriangle = (
  points: readonly Vec3[],
  plane: CutPlane,
): { readonly kept: readonly Vec3[]; readonly crossings: readonly Vec3[] } => {
  const kept: Vec3[] = [];
  const crossings: Vec3[] = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length] as Vec3;
    const [dp, dq] = [distance(plane, p), distance(plane, q)];
    if (dp >= 0) kept.push(p);
    if (dp >= 0 === dq >= 0) return;
    const at = between(p, q, dp / (dp - dq));
    kept.push(at);
    crossings.push(at);
  });
  return { kept, crossings };
};

export type CutSide = "kept" | "gone" | "crossed";

/** Where a mesh lies: whole on one side, or crossed by the plane. */
export const sideOf = ({ positions: p }: Mesh, plane: CutPlane): CutSide => {
  let [min, max] = [Infinity, -Infinity];
  for (let i = 0; i + 2 < p.length; i += 3) {
    const d = distance(plane, { x: p[i] ?? 0, y: p[i + 1] ?? 0, z: p[i + 2] ?? 0 });
    min = Math.min(min, d);
    max = Math.max(max, d);
  }
  if (min >= -1e-6) return "kept";
  return max < 0 ? "gone" : "crossed";
};

interface CutMesh {
  readonly mesh: Mesh;
  readonly segments: readonly Segment[];
}

const cutMesh = (mesh: Mesh, plane: CutPlane, frame: Frame): CutMesh => {
  const positions: number[] = [];
  const indices: number[] = [];
  const segments: Segment[] = [];
  for (let t = 0; t + 2 < mesh.indices.length; t += 3) {
    const corners = [0, 1, 2].map((k) => vertex(mesh, mesh.indices[t + k] ?? 0));
    const { kept, crossings } = cutTriangle(corners, plane);
    const base = positions.length / 3;
    for (const p of kept) positions.push(p.x, p.y, p.z);
    for (let i = 1; i + 1 < kept.length; i += 1) indices.push(base, base + i, base + i + 1);
    const [a, b] = crossings;
    if (a !== undefined && b !== undefined) segments.push([frame.flat(a), frame.flat(b)]);
  }
  return { mesh: { positions, indices }, segments };
};

/** The outlines as faces: one at an even depth is filled, the ones just inside it are holes. */
const facesOf = (rings: readonly (readonly Vec2[])[]) => {
  const depth = rings.map(
    (ring, i) => rings.filter((other, j) => j !== i && pointInRing(ring[0] as Vec2, other)).length,
  );
  return rings.flatMap((ring, i) => {
    if ((depth[i] ?? 0) % 2 === 1) return [];
    const holes = rings.filter(
      (hole, j) => depth[j] === (depth[i] ?? 0) + 1 && pointInRing(hole[0] as Vec2, ring),
    );
    return [{ ring, holes }];
  });
};

const facesMesh = (segments: readonly Segment[], frame: Frame): Mesh => {
  const positions: number[] = [];
  const indices: number[] = [];
  const rings = chainRings(segments).filter((ring) => Math.abs(signedArea(ring)) > 1);
  for (const { ring, holes } of facesOf(rings)) {
    const base = positions.length / 3;
    for (const p of [ring, ...holes].flat()) {
      const at = frame.solid(p);
      positions.push(at.x, at.y, at.z);
    }
    for (const i of triangulate(ring, holes)) indices.push(base + i);
  }
  return { positions, indices };
};

/** Whether the cut through the solid is filled: glass, paint and the ground are open or thin. */
const filled = ({ material, skin, faded, veiled, proxy }: Solid): boolean =>
  material !== "glass" &&
  material !== "terrain" &&
  material !== "water" &&
  skin !== true &&
  faded !== true &&
  veiled !== true &&
  proxy !== true;

const faceSolid = (solid: Solid, mesh: Mesh): Solid[] =>
  mesh.indices.length === 0
    ? []
    : [
        {
          source: solid.source,
          mesh,
          material: "structure",
          color: CUT_BLACK,
          cutFace: true,
          ...(solid.level === undefined ? {} : { level: solid.level }),
        },
      ];

/** The black faces where the plane cuts the solids. */
export const cutFaces = (solids: readonly Solid[], plane: CutPlane): readonly Solid[] => {
  const frame = frameOf(plane);
  return solids.flatMap((solid) => {
    if (!filled(solid) || sideOf(solid.mesh, plane) !== "crossed") return [];
    return faceSolid(solid, facesMesh(cutMesh(solid.mesh, plane, frame).segments, frame));
  });
};

/** What is left of the solids on the kept side, with the cut faces; all of them without a cut. */
export const cutSolids = (
  solids: readonly Solid[],
  plane: CutPlane | undefined,
): readonly Solid[] => {
  if (plane === undefined) return solids;
  const frame = frameOf(plane);
  return solids.flatMap((solid) => {
    const side = sideOf(solid.mesh, plane);
    if (side !== "crossed") return side === "kept" ? [solid] : [];
    const { mesh, segments } = cutMesh(solid.mesh, plane, frame);
    const faces = filled(solid) ? faceSolid(solid, facesMesh(segments, frame)) : [];
    return [{ ...solid, mesh }, ...faces];
  });
};
