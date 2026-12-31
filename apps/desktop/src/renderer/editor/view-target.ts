/**
 * What the editor shows (M3): the plan of a level, a saved view (plan, ceiling, section,
 * elevation) or a sheet. Tools draw only where the drawing is in plan coordinates: the level
 * plan and plan or ceiling views. Sections, elevations and sheets are read-only on screen;
 * their content changes through the model and the properties panel.
 */
import type { LevelId, Model, Phase, SheetId, ViewId } from "@grafita/core";
import {
  derivePlan,
  deriveView,
  imagePlacements,
  layoutSheet,
  type DrawingPrimitive,
  type ImagePlacement,
  type PlanRegistry,
  type SheetLayout,
  type SolidRegistry,
  type ViewFormat,
} from "@grafita/views";

import { NO_EYE, sheetTones, viewEye, type DrawingEye } from "./drawing-tones.ts";
import { sheetInks, viewInks, WORKING, type DrawingInks } from "./drawing-inks.ts";

export type ViewTarget =
  | { readonly kind: "level" }
  | { readonly kind: "view"; readonly id: ViewId }
  | { readonly kind: "sheet"; readonly id: SheetId };

export const LEVEL_TARGET: ViewTarget = { kind: "level" };

export interface ViewSetup {
  readonly plans: PlanRegistry;
  readonly solids: SolidRegistry;
  readonly format: ViewFormat;
}

export interface Shown {
  readonly levelId: LevelId;
  readonly phases: ReadonlySet<Phase> | undefined;
  readonly target: ViewTarget;
  readonly separators?: boolean;
}

/** A target whose view or sheet was deleted falls back to the level plan. */
export const resolveTarget = (model: Model, target: ViewTarget): ViewTarget => {
  if (target.kind === "view" && !model.views.has(target.id)) return LEVEL_TARGET;
  if (target.kind === "sheet" && !model.sheets.has(target.id)) return LEVEL_TARGET;
  return target;
};

/** Whether tools may draw on what is shown: plan coordinates on a level (a plan, a ceiling
 * plan, or the plan a 3D view shows beside it). */
export const drawable = (model: Model, target: ViewTarget): boolean => {
  const resolved = resolveTarget(model, target);
  if (resolved.kind === "level") return true;
  if (resolved.kind === "sheet") return false;
  const kind = model.views.get(resolved.id)?.kind;
  // A 3D view shows its level's plan in the 2D pane (M5C.1): drawn on and picked like it.
  return kind === "plan" || kind === "ceiling" || kind === "3d";
};

/** The level tools draw on once a target opens: a plan view's own level. */
export const levelOfTarget = (model: Model, target: ViewTarget, current: LevelId): LevelId => {
  if (target.kind !== "view") return current;
  const view = model.views.get(target.id);
  return view !== undefined && drawable(model, target) ? view.levelId : current;
};

export interface ShownDrawing extends DrawingInks, DrawingEye {
  readonly primitives: readonly DrawingPrimitive[];
}

/** What the target draws, with the style and background it draws it in. */
export const shownDrawing = (model: Model, shown: Shown, setup: ViewSetup): ShownDrawing => {
  const target = resolveTarget(model, shown.target);
  if (target.kind === "sheet") {
    const sheet = model.sheets.get(target.id);
    if (sheet === undefined) return { primitives: [], ...WORKING, ...NO_EYE };
    const layout = layoutSheet(model, sheet, setup, setup.format);
    const tones = sheetTones(model, layout, setup.solids);
    return { primitives: layout.primitives, ...sheetInks(layout), ...NO_EYE, tones };
  }
  const view = target.kind === "view" ? model.views.get(target.id) : undefined;
  if (view !== undefined)
    return {
      primitives: deriveView(model, view, setup, setup.format),
      ...viewInks(model, view.id),
      ...viewEye(model, view.id, setup.solids),
    };
  const primitives = derivePlan(model, shown.levelId, setup.plans, {
    phases: shown.phases,
    separators: shown.separators,
  });
  return { primitives, ...WORKING, ...NO_EYE };
};

export const exchangePrimitives = (
  model: Model,
  shown: Shown,
  setup: ViewSetup,
): readonly DrawingPrimitive[] => {
  const target = resolveTarget(model, shown.target);
  const view = target.kind === "view" ? model.views.get(target.id) : undefined;
  if (view === undefined) return shownDrawing(model, shown, setup).primitives;
  const plain = { ...view, style: "technical", showBelow: undefined } as const;
  return deriveView(model, plain, setup, setup.format);
};

/** Every sheet laid out, in number order (E01, E02...), for the PDF set (M3.6). */
export const sheetLayouts = (model: Model, setup: ViewSetup): readonly SheetLayout[] =>
  [...model.sheets.values()]
    .sort((a, b) => a.number.localeCompare(b.number))
    .map((sheet) => layoutSheet(model, sheet, setup, setup.format));

export const shownImages = (model: Model, shown: Shown): readonly ImagePlacement[] =>
  drawable(model, shown.target) ? imagePlacements(model, shown.levelId) : [];
