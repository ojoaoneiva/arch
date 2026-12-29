/**
 * Biblioteca (M8, ADR-062): places the content library's model chosen in the library panel.
 * A plant lands with one click, each with its own seed, so a row of palms reads as palms that
 * differ a little, and one click can spread several (library-spread.ts); an object takes a second click towards where its front faces (in steps of
 * 15°), and Space turns it a quarter before placing. Lamps and decoration start at the height
 * their mounting suggests: on a table, on a wall, under the ceiling.
 */
import {
  addElement,
  transaction,
  DEFAULT_LIBRARY_OBJECT,
  LIBRARY_OBJECT,
  newElementId,
  type Element,
  type ElementId,
  type LibraryObjectProps,
  type Vec2,
} from "@grafita/core";
import { modelEntry, type CatalogModel } from "@grafita/content";
import { isPlant, libraryObjectPlan, type DrawingPrimitive } from "@grafita/views";
import { hintOnly, PREVIEW_SOURCE, type Tool, type ToolContext, type ToolStep } from "../tool.ts";
import type { BimDefaults, LibraryDefaults } from "./bim-defaults.ts";
import { spreadPositions } from "./library-spread.ts";

export const LIBRARY_HINTS = {
  place: "hint.libraryPlace",
  turn: "hint.libraryTurn",
  none: "hint.libraryNone",
} as const;

const QUARTER = Math.PI / 2;
const STEP = Math.PI / 12;
/** Where a mounted object's base goes, in mm above the level (VERIFICAR per project). */
const TABLE_TOP = 750;
const WALL_CENTRE = 1700;
const CEILING = 2600;

/** The base height its mounting suggests, for a model `height` mm tall. */
export const mountElevation = (entry: CatalogModel, height: number): number => {
  switch (entry.mount) {
    case "table":
      return TABLE_TOP;
    case "wall":
      return Math.max(0, WALL_CENTRE - height / 2);
    case "ceiling":
      return Math.max(0, CEILING - height);
    case "floor":
      return 0;
  }
};

/** Facing the cursor in 15° steps; `turns` quarters while there is no cursor yet. */
const rotationOf = (position: Vec2, facing: Vec2 | undefined, turns: number): number => {
  if (facing === undefined || Math.hypot(facing.x - position.x, facing.y - position.y) < 200)
    return turns * QUARTER;
  // The model's front is its −y: facing east (angle 0) is a quarter turn.
  const free = Math.atan2(facing.y - position.y, facing.x - position.x) + QUARTER;
  const snapped = Math.round(free / STEP) * STEP;
  return Math.atan2(Math.sin(snapped), Math.cos(snapped));
};

/** A seed of its own for each new plant, the same for the same model state. */
const seedOf = (context: ToolContext, copy: number): number =>
  (context.model.elements.size * 7919 + 13 + copy * 104_729) % 1e6;

interface Placing {
  readonly position: Vec2;
  readonly rotation: number;
  /** Which copy of a spread: each takes the next variant and a seed of its own. */
  readonly copy: number;
}

const objectAt = (context: ToolContext, { position, rotation, copy }: Placing, id: ElementId) => {
  const { model, variant, scale } = context.defaults.library;
  const entry = modelEntry(model);
  if (entry === undefined) return undefined;
  const count = entry.variants.length;
  const chosen = (Math.min(variant, count - 1) + copy) % count;
  const height = (entry.variants[chosen]?.size[2] ?? 0) * scale;
  const props: LibraryObjectProps = {
    ...DEFAULT_LIBRARY_OBJECT,
    model,
    variant: chosen,
    position,
    rotation,
    scale,
    elevation: mountElevation(entry, height),
    seed: seedOf(context, copy),
  };
  const element: Element = {
    id,
    kind: LIBRARY_OBJECT,
    levelId: context.levelId,
    props: { ...props },
  };
  return { element, plant: isPlant(entry.category) };
};

const drawn = (context: ToolContext, elements: readonly Element[]): DrawingPrimitive[] =>
  elements.flatMap((element) =>
    libraryObjectPlan
      .draw(element, { model: context.model, drawPart: () => [] })
      .filter((p) => p.kind !== "fill"),
  );

/** The elements one click sets down: the object, or a plant's spread copies. */
const placing = (context: ToolContext, at: Vec2, rotation: number, id: () => ElementId) => {
  const first = objectAt(context, { position: at, rotation, copy: 0 }, id());
  if (first === undefined) return undefined;
  const { model, scale, spread } = context.defaults.library;
  const count = first.plant ? Math.max(1, Math.round(spread)) : 1;
  if (count === 1) return { elements: [first.element], plant: first.plant };
  const width = (modelEntry(model)?.variants[0]?.size[0] ?? 0) * scale;
  const elements = spreadPositions(at, count, width, seedOf(context, 0)).flatMap(
    (position, copy) => objectAt(context, { position, rotation, copy }, id())?.element ?? [],
  );
  return { elements, plant: true };
};

const commandOf = (elements: readonly Element[]) => {
  const adds = elements.map((e) => addElement(e));
  return adds.length === 1 && adds[0] !== undefined ? adds[0] : transaction("library-spread", adds);
};

/** The Biblioteca tool's model and how; Figuras passes its own chosen plant (M9). */
export type LibraryPick = (defaults: BimDefaults) => LibraryDefaults;

const fromLibrary: LibraryPick = (defaults) => defaults.library;

/** Figuras (M9): the plant chosen in its picker, one per click, as it is. */
export const fromFigure: LibraryPick = (defaults) => ({
  model: defaults.figure.model,
  variant: defaults.figure.variant,
  scale: 1,
  spread: 1,
});

/** The context with the picked model in the library's place: the steps below read that. */
const pickedBy =
  (pick: LibraryPick) =>
  (context: ToolContext): ToolContext => ({
    ...context,
    defaults: { ...context.defaults, library: pick(context.defaults) },
  });

export const createLibraryTool = (pick: LibraryPick = fromLibrary): Tool => {
  const picked = pickedBy(pick);
  let position: Vec2 | undefined;
  let cursorAt: Vec2 | undefined;
  let turns = 0;
  const waiting = (): ToolStep => ({
    ...hintOnly(position === undefined ? LIBRARY_HINTS.place : LIBRARY_HINTS.turn),
    anchor: position,
  });
  const move = (given: ToolContext, cursor: Vec2): ToolStep => {
    const context = picked(given);
    cursorAt = cursor;
    const at = position ?? cursor;
    const rotation = position === undefined ? turns * QUARTER : rotationOf(at, cursor, turns);
    const placed = placing(context, at, rotation, () => PREVIEW_SOURCE);
    if (placed === undefined) return hintOnly(LIBRARY_HINTS.none);
    return { ...waiting(), preview: drawn(context, placed.elements) };
  };
  const place = (context: ToolContext, at: Vec2, rotation: number): ToolStep => {
    const placed = placing(picked(context), at, rotation, newElementId);
    position = undefined;
    if (placed === undefined) return hintOnly(LIBRARY_HINTS.none);
    return { ...waiting(), command: commandOf(placed.elements) };
  };
  const reset = (): ToolStep => {
    position = undefined;
    return waiting();
  };
  return {
    repeats: true,
    start: reset,
    pointerDown: (context, point) => {
      if (position !== undefined)
        return place(context, position, rotationOf(position, point, turns));
      const first = { position: point, rotation: turns * QUARTER, copy: 0 };
      const placed = objectAt(picked(context), first, PREVIEW_SOURCE);
      if (placed === undefined) return hintOnly(LIBRARY_HINTS.none);
      if (placed.plant) return place(context, point, turns * QUARTER);
      position = point;
      return waiting();
    },
    pointerMove: move,
    flip: (context) => {
      if (position !== undefined || cursorAt === undefined) return undefined;
      turns = (turns + 1) % 4;
      return move(context, cursorAt);
    },
    finish: reset,
  };
};
