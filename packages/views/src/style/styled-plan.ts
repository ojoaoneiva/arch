/**
 * A plan redrawn for its style (M10.24 to M10.31): the cut joined into one shape, the slabs
 * filled as built area, the door swings and the fixtures told apart, the floor patterns left out
 * where the style has none. It works on what derivePlan gives, which stays as it was.
 */
import {
  DOOR,
  FURNITURE,
  LIBRARY_OBJECT,
  RAMP,
  SLAB,
  STAIR,
  WALL,
  WINDOW,
  type Element,
  type ElementId,
  type FurnitureProps,
  type LibraryObjectProps,
  type Model,
  type SurfaceProps,
  type Vec2,
  type View,
} from "@grafita/core";
import { modelEntry } from "@grafita/content";
import { furnitureFamily } from "../furniture/families.ts";
import type { DrawingPrimitive, FillTone } from "../primitives/primitives.ts";
import { wallInfo } from "../bim/wall-model.ts";
import { cutRings } from "../bim/wall-plan.ts";
import { rampRing, stairRings } from "../circulation/circulation-model.ts";
import { plantPlan } from "../figure/figure-plan.ts";
import { covered, joinedCut, type CutPiece } from "./joined-cut.ts";
import type { StyleTraits } from "./style-traits.ts";

const CUT: ReadonlySet<FillTone> = new Set(["cut", "cut-light"]);
const HOSTED: ReadonlySet<string> = new Set([DOOR, WINDOW]);
const FIXTURE_GROUPS: ReadonlySet<string> = new Set(["bathroom", "kitchen"]);

const isFixture = (element: Element): boolean => {
  if (element.kind === FURNITURE) {
    const { family } = element.props as unknown as FurnitureProps;
    return FIXTURE_GROUPS.has(furnitureFamily(family)?.group ?? "");
  }
  if (element.kind !== LIBRARY_OBJECT) return false;
  const { model } = element.props as unknown as LibraryObjectProps;
  return FIXTURE_GROUPS.has(modelEntry(model)?.category ?? "");
};

/** The area an element builds over the ground without filling it itself. */
const builtRings = (element: Element): readonly (readonly Vec2[])[] => {
  if (element.kind === SLAB) return [(element.props as unknown as SurfaceProps).boundary];
  if (element.kind === STAIR) return stairRings(element);
  return element.kind === RAMP ? [rampRing(element)] : [];
};

const builtFills = (element: Element): DrawingPrimitive[] =>
  builtRings(element).map((ring) => ({
    kind: "fill",
    source: element.id,
    ring,
    tone: "built",
    style: "detail",
  }));

/** One primitive of an element that is not cut, as the style draws it. */
const redrawn = (p: DrawingPrimitive, element: Element | undefined): DrawingPrimitive => {
  if (element === undefined) return p;
  if (p.kind === "arc" && p.style === "hatch" && HOSTED.has(element.kind))
    return { ...p, style: "swing" };
  if (p.kind === "fill" && p.tone === "object" && isFixture(element))
    return { ...p, tone: "fixture" };
  return p;
};

/** The elements the plan cuts, with the areas it cuts them in. */
const cutPieces = (
  model: Model,
  drawn: readonly DrawingPrimitive[],
): ReadonlyMap<ElementId, readonly CutPiece[]> => {
  const out = new Map<ElementId, CutPiece[]>();
  for (const p of drawn) {
    const element = model.elements.get(p.source);
    if (element === undefined || element.phase === "demolished") continue;
    if (element.kind === WALL) {
      if (out.has(p.source)) continue;
      const info = wallInfo(model, element);
      const rings = info === undefined ? [] : cutRings(info);
      out.set(
        p.source,
        rings.map((ring) => ({ source: p.source, ring })),
      );
    } else if (p.kind === "fill" && CUT.has(p.tone))
      out.set(p.source, [...(out.get(p.source) ?? []), { source: p.source, ring: p.ring }]);
  }
  return out;
};

/** What an element adds before its own lines, and the drawing that takes their place. */
const prepared = (element: Element, traits: StyleTraits) => {
  const plant = element.phase === "demolished" ? undefined : plantPlan(element, traits.plants);
  return { added: [...builtFills(element), ...(plant ?? [])], replaced: plant !== undefined };
};

export const styledPlan = (
  model: Model,
  view: View,
  drawn: readonly DrawingPrimitive[],
  traits: StyleTraits,
): readonly DrawingPrimitive[] => {
  if (!traits.joinedCut) return drawn;
  const pieces = cutPieces(model, drawn);
  const seen = new Map<ElementId, boolean>();
  const out: DrawingPrimitive[] = [];
  for (const p of drawn) {
    const element = model.elements.get(p.source);
    if (element !== undefined && !seen.has(p.source)) {
      const { added, replaced } = prepared(element, traits);
      seen.set(p.source, replaced);
      out.push(...added);
    }
    if (seen.get(p.source) === true) continue;
    if (p.style === "floor" && !traits.floorPatterns) continue;
    if (!pieces.has(p.source)) out.push(redrawn(p, element));
    else if (p.kind !== "fill") out.push(covered(p));
  }
  const owner = view.id as unknown as ElementId;
  return [
    ...out,
    ...joinedCut([...pieces.values()].flat(), { owner, tone: "cut", contour: "outline" }),
  ];
};
