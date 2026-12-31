/** The pointer on the 2D pane: snapped and handed to the active tool, or only selecting. */
import type { Vec2 } from "@grafita/core";
import type { ReadPointer } from "./pick-actions.ts";
import type { Driver, SessionSetup, snapper, WorkingStore } from "./session-working.ts";
import { drawable } from "./view-target.ts";

interface PointerParts {
  readonly snap: ReturnType<typeof snapper>;
  readonly onPlan: () => boolean;
  /** Sections and elevations: selecting, nothing else. */
  readonly read: ReadPointer;
}

export interface PlanPointer {
  /** `additive` (Shift) adds to or removes from the selection instead of replacing it. */
  readonly pointerDown: (point: Vec2, toleranceMm: number, additive?: boolean) => void;
  readonly pointerMove: (point: Vec2, toleranceMm: number) => void;
  /** The primary button released: ends a drag the tool began on the press (M5B.2, M5B.9). */
  readonly pointerUp: (point: Vec2, toleranceMm: number) => void;
}

/** The pointer, snapped, handed to the active tool. */
export const pointerActions = (
  driver: Driver,
  store: WorkingStore,
  { snap, onPlan, read }: PointerParts,
): PlanPointer => ({
  pointerDown: (point, toleranceMm, additive = false) => {
    store.set({ pane: "plan" });
    if (!onPlan()) return;
    if (read.on()) {
      read.down(point, toleranceMm, additive);
      return;
    }
    store.set({ additive });
    driver.apply(store.get().tool.pointerDown(driver.context(), snap(point, toleranceMm)));
  },
  pointerMove: (point, toleranceMm) => {
    if (!onPlan()) return;
    if (read.on()) {
      read.move(point, toleranceMm);
      return;
    }
    driver.apply(store.get().tool.pointerMove(driver.context(), snap(point, toleranceMm)));
  },
  pointerUp: (point, toleranceMm) => {
    if (!onPlan() || read.on()) return;
    const step = store.get().tool.pointerUp?.(driver.context(), snap(point, toleranceMm));
    if (step !== undefined) driver.apply(step);
  },
});

/**
 * The pointer came to the plan: the 3D gesture lets go of it. False on a section or a sheet
 * while a tool of the 3D view is on: their coordinates are not the plan's.
 */
export const planPointer =
  (setup: SessionSetup & { readonly defaultTool: string }, store: WorkingStore) => (): boolean => {
    store.set({ place: undefined });
    const { target, toolId } = store.get();
    return drawable(setup.document.model(), target) || toolId === setup.defaultTool;
  };
