/** Changes of the 3D view's own state (scene-state.ts), told to the interface. */
import type { View3dSettings } from "./bim/view3d-options.ts";
import type { SceneState } from "./scene-state.ts";
import type { Driver, WorkingStore } from "./session-working.ts";

export interface SceneActions {
  readonly setScene: (patch: Partial<SceneState>) => void;
  readonly setSceneSettings: (patch: Partial<View3dSettings>) => void;
  /** The cut plane selected, like an element, or let go of. */
  readonly selectCut: (on: boolean) => void;
}

export const sceneActions = (driver: Driver, store: WorkingStore): SceneActions => {
  const set = (patch: Partial<SceneState>): void => {
    const { scene } = store.get();
    const next = { ...scene, ...patch };
    const cutSelected = next.cutSelected && next.settings.cut !== undefined;
    store.set({ scene: { ...next, cutSelected } });
    driver.publish();
  };
  return {
    setScene: set,
    setSceneSettings: (patch) => {
      set({ settings: { ...store.get().scene.settings, ...patch } });
    },
    selectCut: (cutSelected) => {
      if (store.get().scene.cutSelected === cutSelected) return;
      if (cutSelected) store.set({ selection: new Set() });
      set({ cutSelected });
    },
  };
};
