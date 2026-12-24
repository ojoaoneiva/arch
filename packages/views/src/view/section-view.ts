/**
 * Sections and elevations derived from the 3D solids (M3.1, rule 3: nothing is stored).
 * A section fills what its plane cuts and draws, thin, the edges it sees beyond; an elevation
 * only sees. Feature edges are the mesh edges between faces that are not coplanar (or on the
 * border): triangulation diagonals of a flat face are never drawn.
 */
import type { ElementId, Model, Vec2, View } from "@grafita/core";
import type { DrawingPrimitive, LineStyle } from "../primitives/primitives.ts";
import { deriveSolids, type SolidRegistry, type Solid } from "../solids/solids.ts";
import { facadeFace, faceFills, type Face } from "./elevation-faces.ts";
import { chainRings, cutTriangle, type Segment } from "./section-cut.ts";
import { clipDepth, sectionFrame, type Point3, type SectionFrame } from "./section-frame.ts";
import { createOccluders, visibleParts } from "./section-hidden.ts";
import { drawnInSection, isMassive, penOf } from "./section-pens.ts";

type Tri = readonly [Point3, Point3, Point3];

interface Edge {
  readonly a: number;
  readonly b: number;
  readonly normals: [number, number, number][];
}

const COPLANAR = Math.cos((1 * Math.PI) / 180);

/** Coordinate `axis` (0 x, 1 y, 2 z) of vertex `i`. */
const coord = (p: readonly number[], i: number, axis: number): number => p[3 * i + axis] ?? 0;

const vertexKey = (p: readonly number[], i: number): string =>
  [0, 1, 2].map((axis) => String(Math.round(coord(p, i, axis) * 2))).join(",");

const normalOf = (
  p: readonly number[],
  tri: readonly [number, number, number],
): [number, number, number] => {
  const [i, j, k] = tri;
  const [ax, ay, az] = [0, 1, 2].map((axis) => coord(p, j, axis) - coord(p, i, axis)) as [
    number,
    number,
    number,
  ];
  const [bx, by, bz] = [0, 1, 2].map((axis) => coord(p, k, axis) - coord(p, i, axis)) as [
    number,
    number,
    number,
  ];
  const n: [number, number, number] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
  const l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
};

/** Edges of a mesh where the surface bends (or ends), as vertex index pairs. */
const featureEdges = (
  positions: readonly number[],
  indices: readonly number[],
): [number, number][] => {
  const edges = new Map<string, Edge>();
  for (let t = 0; t < indices.length; t += 3) {
    const tri = [indices[t] ?? 0, indices[t + 1] ?? 0, indices[t + 2] ?? 0] as const;
    const normal = normalOf(positions, tri);
    for (let e = 0; e < 3; e += 1) {
      const a = tri[e] as number;
      const b = tri[(e + 1) % 3] as number;
      const ka = vertexKey(positions, a);
      const kb = vertexKey(positions, b);
      const key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      const edge = edges.get(key) ?? { a, b, normals: [] };
      edge.normals.push(normal);
      edges.set(key, edge);
    }
  }
  return [...edges.values()]
    .filter(({ normals }) => {
      const [n, m] = normals;
      if (n === undefined || m === undefined || normals.length > 2) return true;
      return n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < COPLANAR;
    })
    .map(({ a, b }) => [a, b]);
};

interface Collected {
  readonly cuts: {
    readonly source: ElementId;
    readonly segment: Segment;
    readonly pen?: LineStyle;
  }[];
  readonly occluders: Tri[];
  /** An elevation's painted faces (M5C.13). */
  readonly faces: Face[];
  readonly edges: {
    readonly source: ElementId;
    readonly p: Point3;
    readonly q: Point3;
    readonly pen: LineStyle;
  }[];
}

interface Scope {
  readonly frame: SectionFrame;
  readonly cut: boolean;
  readonly depth: number;
}

/** The part of a triangle within the depth, as occluder triangles. */
const occlude = (tri: Tri, depth: number, out: Collected): void => {
  const kept = clipDepth(tri, 0, depth);
  for (let i = 1; i + 1 < kept.length; i += 1) {
    out.occluders.push([kept[0] as Point3, kept[i] as Point3, kept[i + 1] as Point3]);
  }
};

/** What one triangle gives: its cut (a section), its painted face (an elevation), its cover. */
const collectTriangle = (solid: Solid, tri: Tri, scope: Scope, out: Collected): void => {
  const { source } = solid;
  if (scope.cut) {
    const segment = cutTriangle(tri);
    const cutPen = isMassive(solid) ? {} : { pen: penOf(solid) };
    if (segment !== undefined) out.cuts.push({ source, segment, ...cutPen });
  } else {
    const face = facadeFace(source, solid.material, tri, scope.depth);
    if (face !== undefined) out.faces.push(face);
  }
  occlude(tri, scope.depth, out);
};

const collectSolid = (solid: Solid, scope: Scope, out: Collected): void => {
  const { mesh, source } = solid;
  const p = mesh.positions;
  const pen = penOf(solid);
  const at = (i: number): Point3 =>
    scope.frame.project(coord(p, i, 0), coord(p, i, 1), coord(p, i, 2));
  for (let t = 0; t < mesh.indices.length; t += 3) {
    const tri: Tri = [
      at(mesh.indices[t] ?? 0),
      at(mesh.indices[t + 1] ?? 0),
      at(mesh.indices[t + 2] ?? 0),
    ];
    collectTriangle(solid, tri, scope, out);
  }
  for (const [a, b] of featureEdges(p, mesh.indices)) {
    const clipped = clipSegment(at(a), at(b), 0, scope.depth);
    if (clipped !== undefined) out.edges.push({ source, pen, ...clipped });
  }
};

const collect = (solids: readonly Solid[], scope: Scope): Collected => {
  const out: Collected = { cuts: [], occluders: [], edges: [], faces: [] };
  for (const solid of solids) collectSolid(solid, scope, out);
  return out;
};

const clipSegment = (
  p: Point3,
  q: Point3,
  near: number,
  far: number,
): { p: Point3; q: Point3 } | undefined => {
  if ((p.t < near && q.t < near) || (p.t > far && q.t > far)) return undefined;
  const lerp = (t: number): Point3 => {
    const k = (t - p.t) / (q.t - p.t);
    return { s: p.s + (q.s - p.s) * k, z: p.z + (q.z - p.z) * k, t };
  };
  const lo = Math.max(near, Math.min(p.t, q.t));
  const hi = Math.min(far, Math.max(p.t, q.t));
  if (p.t === q.t) return { p, q };
  return p.t < q.t ? { p: lerp(lo), q: lerp(hi) } : { p: lerp(hi), q: lerp(lo) };
};

interface Cut {
  readonly rings: readonly Vec2[][];
  readonly primitives: readonly DrawingPrimitive[];
}

/** Cut rings and their outlines, element by element (so a cut wall can still be picked). */
const cutOf = (cuts: Collected["cuts"]): Cut => {
  const bySource = new Map<ElementId, { segments: Segment[]; pen?: LineStyle }>();
  for (const { source, segment, pen } of cuts) {
    const known = bySource.get(source) ?? { segments: [], ...(pen === undefined ? {} : { pen }) };
    known.segments.push(segment);
    bySource.set(source, known);
  }
  const rings: Vec2[][] = [];
  const primitives: DrawingPrimitive[] = [];
  for (const [source, { segments, pen }] of bySource) {
    for (const ring of chainRings(segments)) {
      rings.push(ring);
      if (pen === undefined)
        primitives.push({ kind: "fill", source, ring, tone: "cut", style: "detail" });
    }
    const style = pen ?? "detail";
    for (const [a, b] of segments) primitives.push({ kind: "line", source, a, b, style });
  }
  return { rings, primitives };
};

const cache = new WeakMap<Model, Map<View, readonly DrawingPrimitive[]>>();

/** The drawing of a section or elevation view, in (s, z) millimetres. */
export const deriveSection = (
  model: Model,
  view: View,
  solids: SolidRegistry,
): readonly DrawingPrimitive[] => {
  const known = cache.get(model)?.get(view);
  if (known !== undefined) return known;
  if (view.line === undefined) return [];
  const frame = sectionFrame(view.line);
  const filter = view.phases === undefined ? {} : { phases: new Set(view.phases) };
  const cut = view.kind === "section";
  const all = deriveSolids(model, solids, filter).filter((s) => drawnInSection(model, s));
  const collected = collect(all, { frame, cut, depth: view.depth ?? 10_000 });
  const cutDrawn = cutOf(collected.cuts);
  const occluders = createOccluders(collected.occluders, cutDrawn.rings);
  const lines = collected.edges.flatMap(({ source: from, p, q, pen }) =>
    visibleParts(p, q, occluders).map(([a, b]): DrawingPrimitive => ({
      kind: "line",
      source: from,
      a,
      b,
      style: pen,
    })),
  );
  const drawn = [...faceFills(collected.faces), ...cutDrawn.primitives, ...lines];
  const byView = cache.get(model) ?? new Map<View, readonly DrawingPrimitive[]>();
  byView.set(view, drawn);
  cache.set(model, byView);
  return drawn;
};
