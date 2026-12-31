/**
 * Where the illustrated styles stand their figures (M10.26, M10.27): every plant that has a
 * drawing and every person, once per level that draws it, with its base in model millimetres.
 * Sections turn them to the viewer; the 3D engine turns them to the camera.
 */
import {
  ENTOURAGE,
  LIBRARY_OBJECT,
  vec3,
  type Element,
  type ElementId,
  type EntourageProps,
  type LibraryObjectProps,
  type Model,
  type Vec3,
  type ViewId,
} from "@grafita/core";
import type { FigureAngle } from "@grafita/content";
import { drawnOn, levelHeights, type SolidFilter } from "../solids/solids.ts";
import { plantDrawing, type Figure } from "./figure.ts";
import { personDrawing } from "./people-figures.ts";

/** The drawing of a card: a library plant's variant, or a person's pose. */
export type CardFigure =
  | { readonly kind: "plant"; readonly model: string; readonly variant: number }
  | { readonly kind: "person"; readonly figure: EntourageProps["figure"] };

export interface FigureCard {
  readonly source: ElementId;
  readonly figure: CardFigure;
  readonly base: Vec3;
  readonly rotation: number;
  readonly mirrored: boolean;
  readonly scale: number;
  readonly seed: number;
}

export interface CardFilter extends SolidFilter {
  readonly people: boolean;
  /** The view that draws them, for the people of a single view. */
  readonly view?: ViewId | undefined;
}

/** A person's drawing at 35° is the one from the side: a flat figure standing on the floor. */
export const cardDrawing = (card: CardFigure, angle: FigureAngle): Figure | undefined =>
  card.kind === "plant"
    ? plantDrawing(card.model, card.variant, angle)
    : personDrawing(card.figure, angle === "top" ? "top" : "side");

/** Whether an element is a plant with an illustrated drawing. */
export const hasDrawing = (element: Element | undefined): boolean => {
  if (element?.kind !== LIBRARY_OBJECT) return false;
  const p = element.props as unknown as LibraryObjectProps;
  return plantDrawing(p.model, p.variant, "side") !== undefined;
};

/** Whether a person belongs to a view: to every one, or only to its own while that exists. */
export const inItsView = (model: Model, element: Element, view: ViewId | undefined): boolean => {
  if (element.kind !== ENTOURAGE) return true;
  const { onlyView } = element.props as unknown as EntourageProps;
  return onlyView === undefined || onlyView === view || !model.views.has(onlyView);
};

type Placed = Omit<FigureCard, "source" | "base"> & {
  readonly position: { readonly x: number; readonly y: number };
  readonly elevation: number;
};

const plantCard = (p: LibraryObjectProps): Placed | undefined => {
  const figure = { kind: "plant", model: p.model, variant: p.variant } as const;
  return plantDrawing(p.model, p.variant, "side") === undefined ? undefined : { ...p, figure };
};

const placedCard = (model: Model, element: Element, filter: CardFilter): Placed | undefined => {
  if (element.kind === LIBRARY_OBJECT)
    return plantCard(element.props as unknown as LibraryObjectProps);
  if (element.kind !== ENTOURAGE || !filter.people || !inItsView(model, element, filter.view))
    return undefined;
  const p = element.props as unknown as EntourageProps;
  return { ...p, figure: { kind: "person", figure: p.figure }, seed: 0 };
};

export const figureCards = (model: Model, filter: CardFilter): readonly FigureCard[] => {
  const heights = levelHeights(model, filter.explode);
  const { phases, levels } = filter;
  return [...model.elements.values()].flatMap((element) => {
    if (phases !== undefined && !phases.has(element.phase ?? "new")) return [];
    const placed = placedCard(model, element, filter);
    if (placed === undefined) return [];
    const { figure, rotation, mirrored, scale, seed, position, elevation } = placed;
    return drawnOn(model, element.levelId)
      .filter((id) => levels === undefined || levels.has(id))
      .map((id) => ({
        source: element.id,
        figure,
        base: vec3(position.x, position.y, (heights.get(id) ?? 0) + elevation),
        rotation,
        mirrored,
        scale,
        seed,
      }));
  });
};
