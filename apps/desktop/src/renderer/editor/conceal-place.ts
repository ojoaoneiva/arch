/**
 * Hiding elements in one view (M11.4, M11.5, ADR-080). The plan pane and the 3D pane hide apart:
 * each one's list is the saved view's it shows, or the project's for the working plan and the
 * working 3D view. Showing what is hidden is a mode of the pane, not of the model.
 */
import { concealedIn, type ConcealPlace, type ElementId, type Model } from "@grafita/core";
import { resolveTarget, type ViewTarget } from "./target.ts";

export type Pane = "plan" | "scene";

/** The list a pane hides by; none for a sheet, whose views hide on their own. */
export const placeOf = (model: Model, target: ViewTarget, pane: Pane): ConcealPlace | undefined => {
  const resolved = resolveTarget(model, target);
  if (resolved.kind === "sheet") return pane === "scene" ? { kind: "scene" } : undefined;
  const view = resolved.kind === "view" ? model.views.get(resolved.id) : undefined;
  if (view === undefined || (view.kind === "3d") !== (pane === "scene")) return { kind: pane };
  // The detail of a cabinet run draws it whole.
  return view.kind === "joinery" ? undefined : { kind: "view", id: view.id };
};

export const concealedAt = (model: Model, target: ViewTarget, pane: Pane): readonly ElementId[] => {
  const place = placeOf(model, target, pane);
  return place === undefined ? [] : concealedIn(model, place);
};
