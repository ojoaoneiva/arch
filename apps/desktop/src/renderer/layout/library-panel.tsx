/** The furniture library (M2.10): parametric families by group; a click starts placing one. */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface LibraryItem {
  readonly id: string;
  readonly group: string;
}

export interface LibraryPanelProps {
  readonly items: readonly LibraryItem[];
  readonly active: string | undefined;
  readonly onPlace: (id: string) => void;
}

export const LibraryPanel = ({ items, active, onPlace }: LibraryPanelProps): JSX.Element => {
  const t = useTranslate();
  const groups = [...new Set(items.map((item) => item.group))];
  return (
    <section aria-label={t("panel.library")} className="app-library">
      <h3 className="app-panel-heading">{t("panel.library")}</h3>
      {groups.map((group) => (
        <ul className="app-tree" key={group}>
          <li className="app-tree-row app-tree-heading">{t(`furniture.groups.${group}`)}</li>
          {items
            .filter((item) => item.group === group)
            .map((item) => (
              <li className="app-tree-row" data-current={item.id === active} key={item.id}>
                <button
                  className="app-link-button"
                  onClick={() => {
                    onPlace(item.id);
                  }}
                  type="button"
                >
                  {t(`furniture.${item.id}`)}
                </button>
              </li>
            ))}
        </ul>
      ))}
    </section>
  );
};
