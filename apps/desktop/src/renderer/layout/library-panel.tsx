/**
 * A library of the left panel (M2.10, M4.5): parametric furniture families or joinery presets
 * by group; a click starts placing one.
 */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface LibraryItem {
  readonly id: string;
  readonly group: string;
}

/** i18n keys: the panel title and the prefixes of group and item names. */
export interface LibraryKeys {
  readonly title: string;
  readonly group: string;
  readonly item: string;
}

const FURNITURE_KEYS: LibraryKeys = {
  title: "panel.library",
  group: "furniture.groups",
  item: "furniture",
};

export interface LibraryPanelProps {
  readonly keys?: LibraryKeys;
  readonly items: readonly LibraryItem[];
  readonly active: string | undefined;
  readonly onPlace: (id: string) => void;
}

export const LibraryPanel = ({
  items,
  active,
  onPlace,
  keys = FURNITURE_KEYS,
}: LibraryPanelProps): JSX.Element => {
  const t = useTranslate();
  const groups = [...new Set(items.map((item) => item.group))];
  return (
    <section aria-label={t(keys.title)} className="app-library">
      <h3 className="app-panel-heading">{t(keys.title)}</h3>
      {groups.map((group) => (
        <ul className="app-tree" key={group}>
          <li className="app-tree-row app-tree-heading">{t(`${keys.group}.${group}`)}</li>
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
                  {t(`${keys.item}.${item.id}`)}
                </button>
              </li>
            ))}
        </ul>
      ))}
    </section>
  );
};
