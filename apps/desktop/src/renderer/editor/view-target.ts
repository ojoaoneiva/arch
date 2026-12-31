/**
 * What the editor shows (M3): the plan of a level, a saved view (plan, ceiling, section,
 * elevation) or a sheet. Tools draw only where the drawing is in plan coordinates: the level
 * plan and plan or ceiling views. Sections, elevations and sheets are read-only on screen;
 * their content changes through the model and the properties panel.
 */
import {
  withHosted,
  type Element,
  type ElementId,
  type LevelId,
  type Model,
  type Phase,
  type View,
} from "@grafita/core";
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
import { revealingInks } from "@grafita/render2d";
import { concealedAt } from "./conceal-place.ts";
import { resolveTarget, type ViewTarget } from "./target.ts";
import { sheetInks, viewInks, WORKING, type DrawingInks } from "./drawing-inks.ts";

export { LEVEL_TARGET, resolveTarget, type ViewTarget } from "./target.ts";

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
  /** The plan pane shows what it hides (M11.5): everything drawn, in the inks that tell them. */
  readonly revealing?: "plan" | "scene" | undefined;
}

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

type Hidden = readonly ElementId[] | undefined;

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
  const hidden = shown.revealing === "plan" ? undefined : concealedAt(model, target, "plan");
  const drawn = view === undefined ? workingPlan(model, shown, { setup, hidden }) : undefined;
  const drawing = drawn ?? savedView(model, { ...(view as View), concealed: hidden }, setup);
  if (hidden !== undefined) return drawing;
  const marked = withHosted(model, concealedAt(model, target, "plan"));
  return { ...drawing, inks: revealingInks(drawing.inks, marked) };
};

const savedView = (model: Model, view: View, setup: ViewSetup): ShownDrawing => ({
  primitives: deriveView(model, view, setup, setup.format),
  ...viewInks(model, view.id),
  ...viewEye(model, view.id, setup.solids),
});

const workingPlan = (
  model: Model,
  { levelId, phases, separators }: Shown,
  { setup, hidden }: { readonly setup: ViewSetup; readonly hidden: Hidden },
): ShownDrawing => {
  const concealed = withHosted(model, hidden);
  const include = (element: Element): boolean => !concealed.has(element.id);
  const primitives = derivePlan(model, levelId, setup.plans, { phases, separators, include });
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
