/**
 * Ctrl+C, Ctrl+X, Ctrl+V and Ctrl+D on the selection (M5C.2). The clipboard lives in the session,
 * in memory: nothing goes to the system clipboard (project content stays in the app, doc 11).
 * Copy keeps the selected elements with what they host (a wall's doors) and the cursor where
 * it happened; paste puts them on the current level, moved by how far the cursor went since,
 * or a step aside when it did not move. Each is one command, so one undo step.
 */
import {
  dependantsOf,
  pasteElements,
  removeElements,
  translation,
  vec2,
  type Element,
  type Vec2,
} from "@grafita/core";
import type { Driver, SessionSetup, WorkingStore } from "./session-working.ts";

/** Where a paste goes when the cursor stayed put: a step aside, so the copy shows. */
const STEP = vec2(500, -500);

export interface ClipboardActions {
  readonly copySelection: () => void;
  readonly cutSelection: () => void;
  readonly paste: () => void;
  readonly duplicateSelection: () => void;
}

interface Clip {
  readonly elements: readonly Element[];
  readonly origin: Vec2 | undefined;
}

const selected = (store: WorkingStore, setup: SessionSetup): readonly Element[] => {
  const model = setup.document.model();
  const ids = [...store.get().selection];
  const all = [...ids, ...dependantsOf(model, setup.definitions, ids)];
  return [...new Set(all)].flatMap((id) => {
    const element = model.elements.get(id);
    return element === undefined ? [] : [element];
  });
};

const offset = (origin: Vec2 | undefined, cursor: Vec2 | undefined): Vec2 => {
  if (origin === undefined || cursor === undefined) return STEP;
  const d = vec2(cursor.x - origin.x, cursor.y - origin.y);
  return Math.hypot(d.x, d.y) < 1 ? STEP : d;
};

export const clipboardActions = (
  driver: Driver,
  store: WorkingStore,
  setup: SessionSetup,
): ClipboardActions => {
  let clip: Clip | undefined;
  const put = (elements: readonly Element[], by: Vec2): void => {
    if (elements.length === 0) return;
    const levelId = store.get().levelId;
    const here = elements.map((e) => ({ ...e, levelId }));
    const { command, copies } = pasteElements(here, translation(by));
    driver.apply({ ...store.get().step, command, selection: new Set(copies) });
  };
  const copy = (): void => {
    const elements = selected(store, setup);
    if (elements.length > 0) clip = { elements, origin: store.get().cursor };
  };
  return {
    copySelection: copy,
    cutSelection: () => {
      copy();
      if (clip === undefined || store.get().selection.size === 0) return;
      const command = removeElements(clip.elements.map((e) => e.id));
      driver.apply({ ...store.get().step, command, selection: new Set() });
    },
    paste: () => {
      if (clip !== undefined) put(clip.elements, offset(clip.origin, store.get().cursor));
    },
    duplicateSelection: () => {
      put(selected(store, setup), STEP);
    },
  };
};
