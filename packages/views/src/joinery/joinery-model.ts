/**
 * A cabinet run in plan, in 3D and as a cut list (M4.1). The boards come from joinery-panels;
 * here they become furniture-like parts placed on the plan, so the plan shows what is seen from
 * above and the 3D view extrudes the same boards. Wall units (raised above the cut height of a
 * plan, 1.20 m) are drawn thin, as is usual for what lies above the cutting plane.
 */
import { applyAffine, JOINERY, type Element, type JoineryProps } from "@grafita/core";
import { extrude, mergeMeshes } from "@grafita/geometry";
import { box, type Part } from "../furniture/parts.ts";
import { furnitureMatrix, seenFromAbove } from "../furniture/furniture-plan.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { Solid, SolidRepresentation } from "../solids/solids.ts";
import { joineryPanels, type Panel, type PanelRole } from "./joinery-panels.ts";

/** Plans cut at 1.20 m: a run that starts above it is drawn as seen beyond the cut. */
export const PLAN_CUT_HEIGHT = 1200;

const partOf = (p: Panel): Part => box(p.x, p.y, { w: p.w, d: p.d }, { z0: p.z, h: p.h });

/** The boards as parts in plan coordinates (heights relative to the run's base). */
export const joineryParts = (props: JoineryProps): readonly Part[] => {
  const m = furnitureMatrix(props);
  return joineryPanels(props).map((panel) => {
    const part = partOf(panel);
    return { ...part, ring: part.ring.map((q) => applyAffine(m, q)) };
  });
};

const raised = (primitives: readonly DrawingPrimitive[]): DrawingPrimitive[] =>
  primitives.map((p) => (p.kind === "fill" ? { ...p, tone: "surface" } : { ...p, style: "hatch" }));

const cache = new WeakMap<object, readonly DrawingPrimitive[]>();

export const joineryPlan: PlanRepresentation = {
  kind: JOINERY,
  draw: (element: Element) => {
    const known = cache.get(element);
    if (known !== undefined) return known;
    const props = element.props as unknown as JoineryProps;
    const seen = seenFromAbove(element.id, joineryParts(props));
    const drawn = props.elevation >= PLAN_CUT_HEIGHT ? raised(seen) : seen;
    cache.set(element, drawn);
    return drawn;
  },
};

const joinerySolids = (element: Element): readonly Solid[] => {
  const props = element.props as unknown as JoineryProps;
  const meshes = joineryParts(props).map((part) =>
    extrude(part.ring, props.elevation + part.z0, props.elevation + part.z1),
  );
  return [{ source: element.id, mesh: mergeMeshes(meshes), material: "furniture" }];
};

export const JOINERY_SOLIDS: SolidRepresentation = { kind: JOINERY, solids: joinerySolids };

/** One line of the cut list: boards of the same role and size, counted. */
export interface CutItem {
  readonly role: PanelRole;
  /** Board sizes, longest first, in millimetres. */
  readonly length: number;
  readonly width: number;
  readonly thickness: number;
  readonly count: number;
}

const sizesOf = (p: Panel): readonly [number, number, number] => {
  const [a, b, c] = [Math.round(p.w), Math.round(p.d), Math.round(p.h)];
  const length = Math.max(a, b, c);
  const thickness = Math.min(a, b, c);
  return [length, a + b + c - length - thickness, thickness];
};

/** The cut list (lista de peças) of a run, grouped by role and size, in role order. */
export const cutList = (props: JoineryProps): readonly CutItem[] => {
  const items = new Map<string, CutItem>();
  for (const panel of joineryPanels(props)) {
    const [length, width, thickness] = sizesOf(panel);
    const key = `${panel.role}:${String(length)}:${String(width)}:${String(thickness)}`;
    const known = items.get(key);
    items.set(
      key,
      known === undefined
        ? { role: panel.role, length, width, thickness, count: 1 }
        : { ...known, count: known.count + 1 },
    );
  }
  return [...items.values()];
};
