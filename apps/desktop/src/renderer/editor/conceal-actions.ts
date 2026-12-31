/** What the interface asks of the hidden elements of a pane (conceal-place.ts); each a command. */
import { concealedIn, setConcealed, type ElementId } from "@grafita/core";
import { placeOf, type Pane } from "./conceal-place.ts";
import type { Driver, SessionSetup, WorkingStore } from "./session-working.ts";

export interface ConcealActions {
  /** Hides the selection in the pane, or shows again what of it is hidden there. */
  readonly conceal: (pane?: Pane) => void;
  readonly unconceal: (pane?: Pane) => void;
  readonly unconcealAll: (pane: Pane) => void;
  /** Shows what the pane hides, in colour over the rest; undefined ends it. */
  readonly reveal: (pane: Pane | undefined) => void;
  /** On and off, in the pane last worked on. */
  readonly toggleReveal: () => void;
  /** The pane last worked on, which the shortcuts mean. */
  readonly usePane: (pane: Pane) => void;
}

type Edit = (hidden: readonly ElementId[], selection: ReadonlySet<ElementId>) => ElementId[];

const ADD: Edit = (hidden, selection) => [...new Set([...hidden, ...selection])];
const TAKE: Edit = (hidden, selection) => hidden.filter((id) => !selection.has(id));

export const concealActions = (
  driver: Driver,
  store: WorkingStore,
  { setup, refresh }: { readonly setup: SessionSetup; readonly refresh: () => void },
): ConcealActions => {
  const change = (pane: Pane, edit: Edit): void => {
    const model = setup.document.model();
    const place = placeOf(model, store.get().target, pane);
    if (place === undefined) return;
    const before = concealedIn(model, place);
    const after = edit(before, store.get().selection);
    if (after.length === before.length) return;
    // What was just hidden is no longer there to be selected.
    driver.apply({
      ...store.get().step,
      command: setConcealed(place, after),
      selection: new Set(),
    });
  };
  const reveal = (revealing: Pane | undefined): void => {
    if (store.get().revealing === revealing) return;
    store.set({ revealing, selection: new Set() });
    refresh();
  };
  return {
    reveal,
    toggleReveal: () => {
      reveal(store.get().revealing === undefined ? store.get().pane : undefined);
    },
    conceal: (pane = store.get().pane) => {
      change(pane, ADD);
    },
    unconceal: (pane = store.get().pane) => {
      change(pane, TAKE);
    },
    unconcealAll: (pane) => {
      change(pane, () => []);
      store.set({ revealing: undefined });
      refresh();
    },
    usePane: (pane) => {
      store.set({ pane });
    },
  };
};
