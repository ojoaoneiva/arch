/**
 * What the plan shows (level, phases) and what new building elements start with. Interface
 * state only: none of it changes the model.
 */
import type { LevelId, Phase, ProjectDocument } from "@grafita/core";
import type { SnapOptions } from "@grafita/views";
import type { Driver, Working, WorkingStore } from "./session-working.ts";
import type { BimDefaults } from "./tools/bim/bim-defaults.ts";
import { LEVEL_TARGET } from "./view-target.ts";

export interface ViewActions {
  /** Shows and draws on the plan of another level (M2.1); the selection is cleared. */
  readonly setLevel: (id: LevelId) => void;
  /** Shows only these renovation phases (M2.9); undefined shows all. */
  readonly setPhases: (phases: ReadonlySet<Phase> | undefined) => void;
  /** Changes what new building elements start with. */
  readonly setDefaults: (patch: Partial<BimDefaults>) => void;
  readonly setSnapOptions: (options: SnapOptions) => void;
  /** Shows or hides the room separators on the plan (M5B.9). */
  readonly setSeparators: (shown: boolean) => void;
}

type Derive = () => Pick<Working, "primitives" | "pickable" | "images">;

export const viewActions = (
  driver: Driver,
  store: WorkingStore,
  derive: Derive,
  document: ProjectDocument,
): ViewActions => ({
  setLevel: (levelId) => {
    if (!document.model().levels.has(levelId)) return;
    if (driver.busy()) driver.leaveSequence();
    store.set({ levelId, selection: new Set(), target: LEVEL_TARGET });
    store.set(derive());
    driver.apply(store.get().tool.start(driver.context()));
  },
  setPhases: (phases) => {
    store.set({ phases });
    store.set(derive());
    driver.apply(store.get().step);
  },
  setDefaults: (patch) => {
    store.set({ defaults: { ...store.get().defaults, ...patch } });
    driver.apply(store.get().step);
  },
  setSeparators: (separators) => {
    if (store.get().separators === separators) return;
    store.set({ separators });
    store.set(derive());
    driver.apply(store.get().step);
  },
  setSnapOptions: (options) => {
    store.set({ options });
  },
});
