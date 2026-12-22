/** Project tree: levels and 2D views (doc 08, section 12). Items come from the model via props. */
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
}

const Group = ({
  title,
  items,
}: {
  readonly title: string;
  readonly items: readonly NavigatorItem[];
}): JSX.Element => (
  <li className="app-tree-group">
    <span className="app-tree-row app-tree-heading">
      {title}
      <span className="app-tree-count">{items.length}</span>
    </span>
    <ul className="app-tree">
      {items.map((item) => (
        <li className="app-tree-row" key={item.id}>
          {item.title}
          {item.detail === undefined ? null : (
            <span className="app-tree-detail">{item.detail}</span>
          )}
        </li>
      ))}
    </ul>
  </li>
);

export const NavigatorPanel = ({ levels, plans }: NavigatorPanelProps): JSX.Element => {
  const t = useTranslate();
  return (
    <ul aria-label={t("panel.project")} className="app-tree">
      <Group items={levels} title={t("panel.levels")} />
      <Group items={plans} title={t("panel.plans")} />
    </ul>
  );
};
