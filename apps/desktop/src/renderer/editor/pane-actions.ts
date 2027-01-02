/** What the panes share: the 3D view's settings, what each hides, and what Esc leaves. */
import { concealActions, type ConcealActions } from "./conceal-actions.ts";
import { sceneActions, type SceneActions } from "./scene-actions.ts";
import type { SessionActions } from "./session-actions.ts";
import type { Driver, SessionSetup, WorkingStore } from "./session-working.ts";
import type { Space } from "./space/space-session.ts";

export type PaneActions = SceneActions & ConcealActions;

export const paneActions = (
  driver: Driver,
  store: WorkingStore,
  setup: SessionSetup,
  refresh: () => void,
): PaneActions => ({
  ...sceneActions(driver, store),
  ...concealActions(driver, store, { setup, refresh }),
});

/** The 3D gesture reads typed values first, and Esc undoes it before anything else. */
export const keysWithSpace = (
  keys: SessionActions,
  space: Space,
  leave: () => boolean,
): SessionActions => ({
  ...keys,
  typed: (text) => space.typed(text) || keys.typed(text),
  escape: () => space.cancel() || keys.escape() || space.actions.leave() || leave(),
});

/** Esc, once nothing else is going on: lets go of the cut plane, then stops showing the hidden. */
export const leaveModes = (store: WorkingStore, session: PaneActions): boolean => {
  const { scene, revealing } = store.get();
  if (scene.cutSelected) session.selectCut(false);
  else if (revealing !== undefined) session.reveal(undefined);
  else return false;
  return true;
};
