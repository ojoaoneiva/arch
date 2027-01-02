/** The hidden elements of a pane bound to the session (M11.4, M11.5): row, bar and menu. */
import { useMemo, useState, type JSX, type MouseEvent } from "react";
import { withHosted, type Model } from "@grafita/core";
import { concealedAt, placeOf, type Pane } from "../editor/conceal-place.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { CanvasMenu, type CanvasMenuItem } from "../layout/canvas-menu.tsx";
import { HiddenRow } from "../layout/hidden-row.tsx";
import { RevealBanner } from "../layout/reveal-banner.tsx";
import { useEditorValue } from "./use-editor-value.ts";

interface PaneProps {
  readonly session: EditorSession;
  readonly pane: Pane;
}

/** Hidden elements still in the model: a file may name some that are gone. */
const useHidden = ({ session, pane }: PaneProps) => {
  const model: Model = useEditorValue(session, (s) => s.model, session.state().model);
  const target = useEditorValue(session, (s) => s.target, session.state().target);
  const revealing = useEditorValue(session, (s) => s.revealing, undefined) === pane;
  return useMemo(() => {
    const ids = concealedAt(model, target, pane).filter((id) => model.elements.has(id));
    const possible = placeOf(model, target, pane) !== undefined;
    return { ids, all: withHosted(model, ids), possible, revealing };
  }, [model, target, pane, revealing]);
};

export const HiddenRowContainer = (props: PaneProps): JSX.Element | null => {
  const { session, pane } = props;
  const { ids, possible, revealing } = useHidden(props);
  if (!possible) return null;
  return (
    <HiddenRow
      count={ids.length}
      onReveal={(on) => {
        session.reveal(on ? pane : undefined);
      }}
      revealing={revealing}
    />
  );
};

export const RevealContainer = (props: PaneProps): JSX.Element | null => {
  const { session, pane } = props;
  const { ids, all, revealing } = useHidden(props);
  const selection = useEditorValue(session, (s) => s.selection, session.state().selection);
  if (!revealing) return null;
  const chosen = [...selection];
  const shows = chosen.some((id) => all.has(id));
  const action = shows ? "show" : "hide";
  return (
    <RevealBanner
      action={chosen.length === 0 ? undefined : action}
      count={ids.length}
      onAction={() => {
        if (shows) session.unconceal(pane);
        else session.conceal(pane);
      }}
      onLeave={() => {
        session.reveal(undefined);
      }}
      onShowAll={() => {
        session.unconcealAll(pane);
      }}
    />
  );
};

const itemsOf = (
  { session, pane }: PaneProps,
  { revealing, all }: Pick<ReturnType<typeof useHidden>, "revealing" | "all">,
): readonly CanvasMenuItem[] => {
  const { selection } = session.state();
  const chosen = [...selection];
  const hide = {
    labelKey: "conceal.hide",
    shortcut: "EH",
    run: () => {
      session.conceal(pane);
    },
  };
  const unhide = {
    labelKey: "conceal.unhide",
    shortcut: "EU",
    run: () => {
      session.unconceal(pane);
    },
  };
  const mode = {
    labelKey: revealing ? "conceal.leave" : "conceal.show",
    shortcut: "RH",
    run: () => {
      session.reveal(revealing ? undefined : pane);
    },
  };
  return [
    ...(chosen.some((id) => !all.has(id)) ? [hide] : []),
    ...(revealing && chosen.some((id) => all.has(id)) ? [unhide] : []),
    mode,
  ];
};

type Point = { readonly x: number; readonly y: number };

export interface CanvasMenuParts {
  readonly menu: JSX.Element | null;
  readonly onRightPress: (event: MouseEvent<HTMLCanvasElement>) => void;
  readonly onContextMenu: (event: MouseEvent<HTMLCanvasElement>) => void;
}

/**
 * The right-click menu of a pane. `pick` selects what is under the pointer, unless the click
 * fell on the selection; `moved` tells a right drag (a pan) from a click.
 */
export const useCanvasMenu = (
  props: PaneProps,
  pick: (event: MouseEvent<HTMLCanvasElement>) => void,
): CanvasMenuParts => {
  const [at, setAt] = useState<Point | undefined>(undefined);
  const [press, setPress] = useState<Point | undefined>(undefined);
  const hidden = useHidden(props);
  const close = useMemo(
    () => () => {
      setAt(undefined);
    },
    [],
  );
  const menu =
    at === undefined || !hidden.possible ? null : (
      <CanvasMenu at={at} items={itemsOf(props, hidden)} onClose={close} />
    );
  return {
    menu,
    onRightPress: (event: MouseEvent<HTMLCanvasElement>): void => {
      if (event.button === 2) setPress({ x: event.clientX, y: event.clientY });
    },
    onContextMenu: (event: MouseEvent<HTMLCanvasElement>): void => {
      event.preventDefault();
      const { clientX: x, clientY: y } = event;
      if (press !== undefined && Math.hypot(x - press.x, y - press.y) > 4) return;
      props.session.usePane(props.pane);
      pick(event);
      const box = event.currentTarget.getBoundingClientRect();
      setAt({ x: x - box.left, y: y - box.top });
    },
  };
};
