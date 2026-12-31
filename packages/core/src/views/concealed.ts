/**
 * Elements hidden in one view (M11.4, ADR-080): each saved view keeps its own list, and the
 * project keeps the two of the drawings that are not saved views, the levels' plan and the
 * working 3D view. Only the drawing changes: walls still join and rooms still close against
 * what is hidden, and quantities count it.
 */
import type { ElementId, ViewId } from "../ids.ts";
import type { Model } from "../model/model.ts";

export interface ProjectConcealed {
  /** Hidden in the plan of the levels. */
  readonly plan?: readonly ElementId[] | undefined;
  /** Hidden in the working 3D view. */
  readonly scene?: readonly ElementId[] | undefined;
}

/** The drawing whose hidden elements are meant. */
export type ConcealPlace =
  | { readonly kind: "plan" }
  | { readonly kind: "scene" }
  | { readonly kind: "view"; readonly id: ViewId };

export const concealedIn = (model: Model, place: ConcealPlace): readonly ElementId[] => {
  if (place.kind === "view") return model.views.get(place.id)?.concealed ?? [];
  return model.project.concealed?.[place.kind] ?? [];
};

const NONE: ReadonlySet<ElementId> = new Set();

/** The hidden elements and what they host: a hidden wall takes its doors and windows with it. */
export const withHosted = (
  model: Model,
  concealed: readonly ElementId[] | undefined,
): ReadonlySet<ElementId> => {
  if (concealed === undefined || concealed.length === 0) return NONE;
  const out = new Set(concealed);
  for (const element of model.elements.values())
    if (out.has(element.props["hostId"] as ElementId)) out.add(element.id);
  return out;
};
