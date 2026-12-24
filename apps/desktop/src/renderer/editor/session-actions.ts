/**
 * Session actions that do not come from the pointer: typed values, Esc, delete, select all,
 * panel commands (layers, groups, blocks) and history.
 */
import {
  dependantsOf,
  seriesSource,
  removeElements,
  type BlockId,
  type ElementId,
  type Command,
  type LayerId,
  type ProjectDocument,
} from "@grafita/core";
import { parseTyped, typedPoint } from "./typed-input.ts";
import { hintOnly } from "./tools/tool.ts";
import { createInsertBlockTool } from "./tools/block-tools.ts";
import { flipOpenings } from "./bim/opening-flip.ts";
import { isLocked, type Driver, type SessionSetup, type WorkingStore } from "./session-working.ts";

export interface SessionActions {
  /** A value from the command bar; false when it means nothing to the active tool. */
  readonly typed: (text: string) => boolean;
  /** Esc: ends the sequence (true) or, when there is none, tells the caller to leave the tool. */
  readonly escape: () => boolean;
  readonly deleteSelection: () => void;
  readonly selectAll: () => void;
  /** The line typed in the text field (text tool). */
  readonly enterText: (value: string) => void;
  /**
   * Space on an empty bar (M5B.12): the active tool flips what it places, or the selected doors
   * and windows turn to their next side; false when there is nothing to flip.
   */
  readonly flip: () => boolean;
}

/** Space: the tool's own flip, else the selected openings (M5B.12). */
const flipper = (driver: Driver, store: WorkingStore, setup: SessionSetup) => (): boolean => {
  const { tool, selection } = store.get();
  const own = tool.flip?.(driver.context());
  if (own !== undefined) {
    driver.apply(own);
    return true;
  }
  const command = flipOpenings(setup.document.model(), selection);
  if (command === undefined) return false;
  driver.apply({ ...store.get().step, command });
  return true;
};

export const keyboardActions = (
  driver: Driver,
  store: WorkingStore,
  setup: SessionSetup,
): SessionActions => ({
  typed: (text) => {
    const value = parseTyped(text);
    if (value === undefined) return false;
    const { tool, step, cursor } = store.get();
    const own = value.kind === "number" ? tool.typed?.(driver.context(), value.value) : undefined;
    if (own !== undefined) {
      driver.apply(own);
      return true;
    }
    const point = typedPoint(value, step.anchor, cursor);
    if (point === undefined) return false;
    driver.apply(tool.pointerDown(driver.context(), point));
    return true;
  },
  escape: () => {
    if (driver.busy()) {
      driver.leaveSequence();
      return true;
    }
    if (store.get().selection.size === 0) return false;
    driver.apply({ ...store.get().step, selection: new Set() });
    return true;
  },
  deleteSelection: () => {
    if (store.get().selection.size === 0) return;
    const ids = [...store.get().selection];
    // What the selection hosts goes with it (a door with its wall).
    const dependants = dependantsOf(setup.document.model(), setup.definitions, ids);
    const command = removeElements([...dependants, ...ids]);
    driver.apply({ ...store.get().step, command, selection: new Set() });
  },
  flip: flipper(driver, store, setup),
  enterText: (value) => {
    const { tool } = store.get();
    if (tool.text !== undefined) driver.apply(tool.text(driver.context(), value));
  },
  selectAll: () => {
    const model = setup.document.model();
    const onLevel = [...model.elements.values()].filter(
      (e) => e.levelId === seriesSource(model, store.get().levelId) && !isLocked(model, e.id),
    );
    driver.apply({ ...store.get().step, selection: new Set(onLevel.map((e) => e.id)) });
  },
});

export interface PanelActions {
  /** Runs a panel command (layer, group, block) as one undo step; false if it failed. */
  readonly execute: (command: Command) => boolean;
  readonly setCurrentLayer: (id: LayerId | undefined) => void;
  /** Starts placing a block: each click inserts one. */
  readonly placeBlock: (id: BlockId) => void;
  /** Replaces the selection (a pick in the 3D view). */
  readonly select: (ids: readonly ElementId[]) => void;
}

export const panelActions = (
  driver: Driver,
  store: WorkingStore,
  setup: SessionSetup,
): PanelActions => ({
  execute: (command) => {
    const result = setup.document.execute(command);
    if (!result.ok) setup.onCommandError(result.error);
    driver.apply({ ...store.get().step, selection: store.get().selection });
    return result.ok;
  },
  setCurrentLayer: (id) => {
    store.set({ currentLayer: id });
    driver.apply(store.get().step);
  },
  placeBlock: (id) => {
    if (driver.busy()) driver.leaveSequence();
    store.set({ tool: createInsertBlockTool(id) });
    driver.apply(store.get().tool.start(driver.context()));
  },
  select: (ids) => {
    driver.apply({ ...store.get().step, selection: new Set(ids) });
  },
});

export const historyActions = (
  driver: Driver,
  store: WorkingStore,
  document: ProjectDocument,
): { readonly undo: () => void; readonly redo: () => void } => {
  const after = (move: () => unknown) => (): void => {
    move();
    driver.apply(hintOnly(store.get().step.hintKey));
  };
  return { undo: after(document.undo), redo: after(document.redo) };
};
