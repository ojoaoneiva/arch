/**
 * Container of the window configurator (M5B.17): reads the window's leaves and turns each edit
 * into one command on the window (rule 2).
 */
import type { Element, WindowPanel, WindowProps, WindowTransom } from "@grafita/core";
import type { JSX } from "react";
import {
  addPanel,
  editPanel,
  editTransom,
  leavesCommand,
  leavesOf,
  plainCommand,
  removePanel,
} from "../editor/bim/window-leaves.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { WindowLeaves } from "../layout/window-leaves.tsx";

interface Props {
  readonly session: EditorSession;
  readonly window: Element;
}

export const WindowLeavesPanel = ({ session, window }: Props): JSX.Element => {
  const { panels, transom, configured } = leavesOf(window);
  const apply = (
    next: readonly WindowPanel[] | undefined,
    top: WindowTransom | undefined,
  ): void => {
    if (next !== undefined) session.execute(leavesCommand(window, next, top));
  };
  return (
    <WindowLeaves
      configured={configured}
      onAdd={() => {
        apply(addPanel(panels), transom);
      }}
      onPanel={(index, key, value) => {
        apply(editPanel(panels, index, key, value), transom);
      }}
      onPlain={() => {
        session.execute(plainCommand(window));
      }}
      onRemove={(index) => {
        apply(removePanel(panels, index), transom);
      }}
      onRemoveTransom={() => {
        apply(panels, undefined);
      }}
      onTransom={(key, value) => {
        const next = editTransom(transom, key, value);
        if (next !== undefined) apply(panels, next);
      }}
      panels={panels}
      window={window.props as unknown as WindowProps}
    />
  );
};
