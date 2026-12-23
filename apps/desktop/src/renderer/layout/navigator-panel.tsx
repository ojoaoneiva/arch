/**
 * Project tree: levels and 2D views (doc 08, section 12). Items come from the model via props;
 * a click on a level shows its plan (M2.1), the + adds a level above the highest.
 */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface NavigatorItem {
  readonly id: string;
  readonly title: string;
  readonly detail?: string;
}

export interface NavigatorPanelProps {
  readonly levels: readonly NavigatorItem[];
  readonly plans: readonly NavigatorItem[];
  readonly activeLevel?: string | undefined;
  readonly onSelectLevel?: (id: string) => void;
  readonly onAddLevel?: () => void;
}

const Rows = ({
  items,
  active,
  onSelect,
}: {
  readonly items: readonly NavigatorItem[];
  readonly active?: string | undefined;
  readonly onSelect?: ((id: string) => void) | undefined;
}): JSX.Element => (
  <ul className="app-tree">
    {items.map((item) => (
      <li className="app-tree-row" data-current={item.id === active} key={item.id}>
        {onSelect === undefined ? (
          item.title
        ) : (
          <button
            aria-pressed={item.id === active}
            className="app-link-button"
            onClick={() => {
              onSelect(item.id);
            }}
            type="button"
          >
            {item.title}
          </button>
        )}
        {item.detail === undefined ? null : <span className="app-tree-detail">{item.detail}</span>}
      </li>
    ))}
  </ul>
);

export const NavigatorPanel = ({
  levels,
  plans,
  activeLevel,
  onSelectLevel,
  onAddLevel,
}: NavigatorPanelProps): JSX.Element => {
  const t = useTranslate();
  return (
    <ul aria-label={t("panel.project")} className="app-tree">
      <li className="app-tree-group">
        <span className="app-tree-row app-tree-heading">
          {t("panel.levels")}
          <span className="app-tree-count">{levels.length}</span>
          {onAddLevel === undefined ? null : (
            <button
              aria-label={t("panel.addLevel")}
              className="app-link-button"
              onClick={onAddLevel}
              title={t("panel.addLevel")}
              type="button"
            >
              +
            </button>
          )}
        </span>
        <Rows active={activeLevel} items={levels} onSelect={onSelectLevel} />
      </li>
      <li className="app-tree-group">
        <span className="app-tree-row app-tree-heading">
          {t("panel.plans")}
          <span className="app-tree-count">{plans.length}</span>
        </span>
        <Rows items={plans} />
      </li>
    </ul>
  );
};
