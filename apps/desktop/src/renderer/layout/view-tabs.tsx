/**
 * One tab per open view (doc 08, design board "6 · Janelas e vistas", M5B.20): side by side
 * as views and sheets open, each with its close button; a tab dragged onto another takes its
 * place, and the middle button closes it. Presentational.
 */
import { useState, type DragEvent, type JSX } from "react";
import { LineIcon } from "../icons/line-icon.tsx";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface ViewTab {
  readonly id: string;
  readonly title: string;
}

export interface ViewTabsProps {
  readonly tabs: readonly ViewTab[];
  readonly activeId: string;
  readonly onSelect: (id: string) => void;
  readonly onClose: (id: string) => void;
  /** Puts the tab `id` at `index`. */
  readonly onMove?: (id: string, index: number) => void;
}

interface TabProps extends Omit<ViewTabsProps, "tabs"> {
  readonly tab: ViewTab;
  readonly index: number;
  readonly drag: readonly [string | undefined, (id: string | undefined) => void];
}

/** Drag a tab onto another to put it there. */
const dragHandlers = ({ tab, index, onMove, drag }: TabProps) => {
  const [dragged, setDragged] = drag;
  return {
    onDragEnd: () => {
      setDragged(undefined);
    },
    onDragOver: (event: DragEvent) => {
      if (dragged !== undefined) event.preventDefault();
    },
    onDragStart: () => {
      setDragged(tab.id);
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      if (dragged !== undefined && dragged !== tab.id) onMove?.(dragged, index);
      setDragged(undefined);
    },
  };
};

const Tab = (props: TabProps) => {
  const { tab, activeId, onSelect, onClose, onMove, drag } = props;
  const t = useTranslate();
  const [dragged] = drag;
  return (
    <div
      className="app-view-tab"
      data-active={tab.id === activeId}
      data-dragged={tab.id === dragged}
      draggable={onMove !== undefined}
      {...dragHandlers(props)}
    >
      <button
        aria-selected={tab.id === activeId}
        className="app-view-tab-title"
        onAuxClick={(event) => {
          if (event.button === 1) onClose(tab.id);
        }}
        onClick={() => {
          onSelect(tab.id);
        }}
        role="tab"
        type="button"
      >
        {tab.title}
      </button>
      <button
        aria-label={t("views.close", { view: tab.title })}
        className="app-view-tab-close"
        onClick={() => {
          onClose(tab.id);
        }}
        type="button"
      >
        <LineIcon name="close" size={9} strokeWidth={2.6} />
      </button>
    </div>
  );
};

export const ViewTabs = ({ tabs, ...rest }: ViewTabsProps): JSX.Element => {
  const t = useTranslate();
  const drag = useState<string | undefined>();
  return (
    <div aria-label={t("views.label")} className="app-view-tabs" role="tablist">
      {tabs.map((tab, index) => (
        <Tab drag={drag} index={index} key={tab.id} tab={tab} {...rest} />
      ))}
    </div>
  );
};
