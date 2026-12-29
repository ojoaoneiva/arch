/**
 * Sections and elevations derived from the 3D solids (M3.1, rule 3: nothing is stored).
 * A section fills what its plane cuts and draws, thin, the edges it sees beyond; an elevation
 * only sees. The joined styles (M10.24) unite what is cut and paint what is behind it; a
 * perspective section (M10.23) moves the points behind the plane and hides lines the same way.
 */
import { TERRAIN, type ElementId, type Model, type Vec2, type View } from "@grafita/core";
import type { DrawingPrimitive, LineStyle } from "../primitives/primitives.ts";
import { deriveSolids, type SolidRegistry, type Solid } from "../solids/solids.ts";
import { covered, joinedCut } from "../style/joined-cut.ts";
import { styleTraits, type StyleTraits } from "../style/style-traits.ts";
import { faceFills, sectionFills } from "./elevation-faces.ts";
import { collect, type Collected, type Scope, type SeenEdge } from "./section-collect.ts";
import { chainRings, type Segment } from "./section-cut.ts";
import { sectionFrame } from "./section-frame.ts";
import { createOccluders, visibleParts, type Occluders } from "./section-hidden.ts";
import { drawnInSection } from "./section-pens.ts";
import { perspectiveOf, squeezeAt, warpOf } from "./section-perspective.ts";

export interface SectionDrawing {
  readonly primitives: readonly DrawingPrimitive[];
  /** The rings the plane cuts, and where it cuts the terrain (for the ground, M10.24). */
  readonly cuts: readonly Vec2[][];
  readonly terrain: readonly Segment[];
}

const EMPTY: SectionDrawing = { primitives: [], cuts: [], terrain: [] };

interface CutOf {
  readonly source: ElementId;
  readonly rings: readonly Vec2[][];
  readonly segments: readonly Segment[];
  readonly pen: LineStyle | undefined;
}

/** Cut rings and segments, element by element (so a cut wall can still be picked). */
const cutsOf = (cuts: Collected["cuts"]): readonly CutOf[] => {
  const bySource = new Map<ElementId, { segments: Segment[]; pen: LineStyle | undefined }>();
  for (const { source, segment, pen } of cuts) {
    const known = bySource.get(source) ?? { segments: [], pen };
    known.segments.push(segment);
    bySource.set(source, known);
  }
  return [...bySource].map(([source, { segments, pen }]) => ({
    source,
    segments,
    pen,
    rings: chainRings(segments),
  }));
};

const cutLines = ({ source, segments, pen = "detail" }: CutOf): DrawingPrimitive[] =>
  segments.map(([a, b]) => ({ kind: "line", source, a, b, style: pen }));

/** Each piece filled and outlined on its own (the working styles). */
const apart = (cuts: readonly CutOf[]): DrawingPrimitive[] =>
  cuts.flatMap((cut) => {
    const fills =
      cut.pen === undefined
        ? cut.rings.map((ring): DrawingPrimitive => ({
            kind: "fill",
            source: cut.source,
            ring,
            tone: "cut",
            style: "detail",
          }))
        : [];
    return [...fills, ...cutLines(cut)];
  });

/** What is built as one shape with one contour; furniture and frames keep their outlines. */
const joined = (cuts: readonly CutOf[], view: View): DrawingPrimitive[] => {
  const built = cuts.filter((c) => c.pen === undefined);
  const pieces = built.flatMap(({ source, rings }) => rings.map((ring) => ({ source, ring })));
  const owner = view.id as unknown as ElementId;
  return [
    ...joinedCut(pieces, { owner, tone: "cut", contour: "outline" }),
    ...built.flatMap(cutLines).map(covered),
    ...cuts.filter((c) => c.pen !== undefined).flatMap(cutLines),
  ];
};

/** Seen this far behind the plane, a line is drawn lighter where the style has a depth cue. */
const FAR = 5000;

const seenLines = (
  edges: readonly SeenEdge[],
  occluders: Occluders,
  { depthCue }: StyleTraits,
): DrawingPrimitive[] =>
  edges.flatMap(({ source, p, q, pen, depth }) => {
    const style = depthCue && depth > FAR && pen !== "ground" ? "distant" : pen;
    return visibleParts(p, q, occluders).map(([a, b]): DrawingPrimitive => ({
      kind: "line",
      source,
      a,
      b,
      style,
    }));
  });

const facesOf = (view: View, traits: StyleTraits): Scope["faces"] => {
  if (traits.tones === "image") return "none";
  if (view.kind === "elevation") return "facade";
  return traits.joinedCut ? "section" : "none";
};

const facesDrawn = (
  { faces }: Collected,
  scope: Scope,
  occluders: Occluders,
): DrawingPrimitive[] =>
  scope.faces === "section" ? sectionFills(faces, occluders.hidden) : faceFills(faces);

/** The solids a section or elevation looks at. */
export const sectionSolids = (
  model: Model,
  view: View,
  registry: SolidRegistry,
): readonly Solid[] => {
  const filter = view.phases === undefined ? {} : { phases: new Set(view.phases) };
  return deriveSolids(model, registry, filter).filter((s) => drawnInSection(model, s));
};

const draw = (model: Model, view: View, solids: readonly Solid[]): SectionDrawing => {
  if (view.line === undefined) return EMPTY;
  const traits = styleTraits(view.style);
  const perspective = perspectiveOf(view, solids);
  const scope: Scope = {
    frame: sectionFrame(view.line),
    cut: view.kind === "section",
    // A perspective looks through the whole building.
    depth: perspective === undefined ? (view.depth ?? 10_000) : Infinity,
    warp: perspective === undefined ? undefined : warpOf(perspective),
    faces: facesOf(view, traits),
    groundApart: traits.joinedCut,
  };
  const collected = collect(solids, scope);
  const all = cutsOf(collected.cuts);
  const isTerrain = (source: ElementId): boolean => model.elements.get(source)?.kind === TERRAIN;
  const cuts = traits.joinedCut ? all.filter((c) => !isTerrain(c.source)) : all;
  const rings = cuts.flatMap((c) => c.rings);
  const squeeze = perspective === undefined ? undefined : squeezeAt(perspective);
  const occluders = createOccluders(collected.occluders, rings, squeeze);
  return {
    primitives: [
      ...facesDrawn(collected, scope, occluders),
      ...(traits.joinedCut ? joined(cuts, view) : apart(cuts)),
      ...seenLines(collected.edges, occluders, traits),
    ],
    cuts: rings,
    terrain: all.filter((c) => isTerrain(c.source)).flatMap((c) => c.segments),
  };
};

const cache = new WeakMap<Model, Map<View, SectionDrawing>>();

/** The drawing of a section or elevation view, in (s, z) millimetres, with what it cut. */
export const sectionDrawing = (
  model: Model,
  view: View,
  registry: SolidRegistry,
): SectionDrawing => {
  const known = cache.get(model)?.get(view);
  if (known !== undefined) return known;
  const drawn = draw(model, view, sectionSolids(model, view, registry));
  const byView = cache.get(model) ?? new Map<View, SectionDrawing>();
  byView.set(view, drawn);
  cache.set(model, byView);
  return drawn;
};

export const deriveSection = (
  model: Model,
  view: View,
  registry: SolidRegistry,
): readonly DrawingPrimitive[] => sectionDrawing(model, view, registry).primitives;
