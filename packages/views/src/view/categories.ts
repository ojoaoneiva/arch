/**
 * Which category each element kind belongs to (M3.2) and what each view hides by default.
 * Templates of technical plans (M3.8) hide what does not belong to them: the plan of finishes
 * shows no furniture, the electrical plan no luminaires, and so on.
 */
import {
  DEVICE,
  type Element,
  type PlanTemplate,
  type View,
  type ViewCategory,
} from "@grafita/core";
import { styleTraits } from "../style/style-traits.ts";

const BY_KIND: Readonly<Record<string, ViewCategory>> = {
  wall: "walls",
  door: "openings",
  window: "openings",
  opening: "openings",
  column: "walls",
  foundation: "walls",
  stair: "surfaces",
  ramp: "surfaces",
  terrain: "surfaces",
  pool: "surfaces",
  slab: "surfaces",
  floor: "surfaces",
  ceiling: "surfaces",
  room: "rooms",
  furniture: "furniture",
  joinery: "furniture",
  object3d: "furniture",
  "library-object": "furniture",
  "block-insert": "furniture",
  text: "annotations",
  dimension: "annotations",
  hatch: "drawing",
  "detail-line": "drawing",
  polyline: "drawing",
  circle: "drawing",
  arc: "drawing",
  image: "drawing",
  "grid-axis": "annotations",
  "level-mark": "annotations",
  comment: "comments",
  entourage: "people",
};

export const categoryOf = (element: Element): ViewCategory => {
  if (element.kind === DEVICE)
    return element.props["system"] === "lighting" ? "lighting" : "electrical";
  return BY_KIND[element.kind] ?? "drawing";
};

const TEMPLATE_HIDDEN: Readonly<Record<PlanTemplate, readonly ViewCategory[]>> = {
  general: [],
  base: ["electrical", "lighting"],
  finishes: ["furniture", "electrical", "lighting"],
  electrical: ["furniture", "lighting", "surfaces"],
  lighting: ["furniture", "electrical", "surfaces"],
};

/** The ceiling plan looks up: no furniture, no floor points (M3.8, board E02). */
const CEILING_HIDDEN: readonly ViewCategory[] = ["furniture", "electrical", "lighting", "rooms"];

/** People show where the style draws them, unless the view says otherwise (M10.27). */
const showsPeople = (view: View): boolean => view.people ?? styleTraits(view.style).people;

/** Categories the view leaves out: its template's, its style's and the ones the user hid. */
export const hiddenCategories = (view: View): ReadonlySet<ViewCategory> => {
  const base = view.kind === "ceiling" ? CEILING_HIDDEN : TEMPLATE_HIDDEN[view.template];
  const people: readonly ViewCategory[] =
    showsPeople(view) && !base.includes("furniture") ? [] : ["people"];
  // Comments are working notes: never in saved views, sheets or PDFs (M5.10).
  return new Set<ViewCategory>([...base, ...people, ...view.hidden, "comments"]);
};
