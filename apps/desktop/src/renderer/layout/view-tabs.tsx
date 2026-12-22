/** One tab per open view (doc 08). Splitting and floating windows come with M1. */
import type { JSX } from "react";
import { Icon } from "../icons/icon.tsx";
import { ICONS } from "../icons/icon-set.ts";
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
}

export const ViewTabs = ({ tabs, activeId, onSelect, onClose }: ViewTabsProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div aria-label={t("views.label")} className="app-view-tabs" role="tablist">
      {tabs.map((tab) => (
        <div className="app-view-tab" data-active={tab.id === activeId} key={tab.id}>
          <button
            aria-selected={tab.id === activeId}
            className="app-view-tab-title"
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
            <Icon size={12} strokes={ICONS.close} />
          </button>
        </div>
      ))}
    </div>
  );
};
