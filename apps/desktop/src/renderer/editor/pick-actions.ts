/**
 * Picking without a tool: what a right click means (M11.4), and the pointer on sections and
 * elevations, which select but are not drawn on: their coordinates are not the plan's.
 */
import type { ElementId, ProjectDocument, Vec2 } from "@grafita/core";
import { pickElement } from "@grafita/views";
import { clickSelection } from "./space/click-selection.ts";
import type { Driver, WorkingStore } from "./session-working.ts";
import { drawable } from "./view-target.ts";
import { resolveTarget } from "./target.ts";

export interface PickActions {
  /** Selects what is under the pointer, unless it is part of the selection already. */
  readonly pickUnder: (point: Vec2, toleranceMm: number) => void;
}

export interface ReadPointer {
  /** Whether a section, an elevation or a detail is shown. */
  readonly on: () => boolean;
  readonly down: (point: Vec2, toleranceMm: number, additive: boolean) => void;
  readonly move: (point: Vec2, toleranceMm: number) => void;
}

const under = (
  store: WorkingStore,
  document: ProjectDocument,
  { point, tolerance }: { readonly point: Vec2; readonly tolerance: number },
): ElementId | undefined => {
  const { elements } = document.model();
  // What a view draws for itself (a joined cut, its title) is no element.
  const own = store.get().primitives.filter((p) => elements.has(p.source));
  return pickElement(own, point, tolerance);
};

export const pickActions = (
  driver: Driver,
  store: WorkingStore,
  document: ProjectDocument,
): PickActions & { readonly read: ReadPointer } => {
  const select = (ids: readonly ElementId[]): void => {
    const { hintKey } = store.get().step;
    driver.apply({ hintKey, preview: [], selection: new Set(ids) });
  };
  return {
    pickUnder: (point, tolerance) => {
      const id = under(store, document, { point, tolerance });
      if (id !== undefined && !store.get().selection.has(id)) select([id]);
    },
    read: {
      on: () => {
        const model = document.model();
        const { target } = store.get();
        return !drawable(model, target) && resolveTarget(model, target).kind === "view";
      },
      down: (point, tolerance, additive) => {
        const id = under(store, document, { point, tolerance });
        select(clickSelection(store.get().selection, id, additive));
      },
      move: (point, tolerance) => {
        const hover = under(store, document, { point, tolerance });
        const { step } = store.get();
        if (step.hover !== hover) driver.apply({ hintKey: step.hintKey, preview: [], hover });
      },
    },
  };
};
