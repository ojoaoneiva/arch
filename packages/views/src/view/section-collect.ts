/**
 * What a section or elevation gathers from the solids before drawing: the segments its plane
 * cuts, the triangles that hide what is behind them, the edges and the painted faces. In a
 * perspective section every point behind the plane is moved once, after clipping (M10.23).
 */
import type { ElementId } from "@grafita/core";
import type { LineStyle } from "../primitives/primitives.ts";
import type { Solid } from "../solids/solids.ts";
import { facadeFace, type Face } from "./elevation-faces.ts";
import type { Tri } from "./occluder-grid.ts";
import { coord, featureEdges } from "./mesh-edges.ts";
import { cutTriangle, type Segment } from "./section-cut.ts";
import { clipDepth, type Point3, type SectionFrame } from "./section-frame.ts";
import { isMassive, penOf } from "./section-pens.ts";
import type { Warp } from "./section-perspective.ts";

export type { Tri } from "./occluder-grid.ts";

export interface CutSegment {
  readonly source: ElementId;
  readonly segment: Segment;
  /** A light solid's cut keeps only its outline, in this pen. */
  readonly pen?: LineStyle;
}

export interface SeenEdge {
  readonly source: ElementId;
  readonly p: Point3;
  readonly q: Point3;
  readonly pen: LineStyle;
  /** Mean depth behind the plane, before any perspective. */
  readonly depth: number;
}

export interface Collected {
  readonly cuts: CutSegment[];
  readonly occluders: Tri[];
  /** The painted faces of an elevation (M5C.13) and of a joined section (M10.24). */
  readonly faces: Face[];
  readonly edges: SeenEdge[];
}

export interface Scope {
  readonly frame: SectionFrame;
  readonly cut: boolean;
  readonly depth: number;
  readonly warp?: Warp | undefined;
  /** Which faces are painted: an elevation's, a joined section's too, or none. */
  readonly faces: "facade" | "section" | "none";
  /** The ground is drawn apart (joined styles): its mesh shows only where it ends. */
  readonly groundApart: boolean;
}

const moved = (scope: Scope, points: readonly Point3[]): readonly Point3[] =>
  scope.warp === undefined ? points : points.map(scope.warp);

/** What one triangle gives: its cut (a section), its painted face, its cover. */
const collectTriangle = (solid: Solid, tri: Tri, scope: Scope, out: Collected): void => {
  const { source } = solid;
  // An elevation with its ground apart draws the line where its plane meets the terrain.
  if (scope.cut || (scope.groundApart && solid.material === "terrain")) {
    const segment = cutTriangle(tri);
    const cutPen = isMassive(solid) ? {} : { pen: penOf(solid) };
    if (segment !== undefined) out.cuts.push({ source, segment, ...cutPen });
  }
  const kept = moved(scope, clipDepth(tri, 0, scope.depth));
  if (scope.faces !== "none") {
    const face = facadeFace(solid, kept, scope.faces);
    if (face !== undefined) out.faces.push(face);
  }
  for (let i = 1; i + 1 < kept.length; i += 1)
    out.occluders.push([kept[0] as Point3, kept[i] as Point3, kept[i + 1] as Point3]);
};

const clipSegment = (p: Point3, q: Point3, far: number): readonly [Point3, Point3] | undefined => {
  if ((p.t < 0 && q.t < 0) || (p.t > far && q.t > far)) return undefined;
  const lerp = (t: number): Point3 => {
    const k = (t - p.t) / (q.t - p.t);
    return { s: p.s + (q.s - p.s) * k, z: p.z + (q.z - p.z) * k, t };
  };
  const lo = Math.max(0, Math.min(p.t, q.t));
  const hi = Math.min(far, Math.max(p.t, q.t));
  if (p.t === q.t) return [p, q];
  return p.t < q.t ? [lerp(lo), lerp(hi)] : [lerp(hi), lerp(lo)];
};

const collectEdges = (
  solid: Solid,
  at: (i: number) => Point3,
  scope: Scope,
  out: Collected,
): void => {
  const ground = scope.groundApart && solid.material === "terrain";
  const pen = ground ? "ground" : penOf(solid);
  for (const { a, b, border } of featureEdges(solid.mesh)) {
    if (ground && !border) continue;
    const clipped = clipSegment(at(a), at(b), scope.depth);
    if (clipped === undefined) continue;
    const [p, q] = moved(scope, clipped) as [Point3, Point3];
    const depth = (clipped[0].t + clipped[1].t) / 2;
    out.edges.push({ source: solid.source, pen, p, q, depth });
  }
};

const projected = ({ mesh }: Solid, frame: SectionFrame): readonly Point3[] =>
  Array.from({ length: mesh.positions.length / 3 }, (_, i) =>
    frame.project(
      coord(mesh.positions, i, 0),
      coord(mesh.positions, i, 1),
      coord(mesh.positions, i, 2),
    ),
  );

const collectSolid = (solid: Solid, scope: Scope, out: Collected): void => {
  const { mesh } = solid;
  const points = projected(solid, scope.frame);
  // Wholly in front of the plane or too far behind it: neither cut nor seen.
  if (points.every((p) => p.t < 0) || points.every((p) => p.t > scope.depth)) return;
  const at = (i: number): Point3 => points[i] as Point3;
  for (let t = 0; t < mesh.indices.length; t += 3) {
    const corner = (k: number): Point3 => at(mesh.indices[t + k] ?? 0);
    collectTriangle(solid, [corner(0), corner(1), corner(2)], scope, out);
  }
  collectEdges(solid, at, scope, out);
};

export const collect = (solids: readonly Solid[], scope: Scope): Collected => {
  const out: Collected = { cuts: [], occluders: [], edges: [], faces: [] };
  for (const solid of solids) collectSolid(solid, scope, out);
  return out;
};
