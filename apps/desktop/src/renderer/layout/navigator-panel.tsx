/**
 * Project tree: levels, saved views and sheets (doc 08, section 12). Items come from the model
 * via props; a click opens the level plan, view or sheet, the + adds one. Presentational.
 */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface NavigatorItem {
  readonly id: string;
  readonly title: string;
  readonly detail?: string;
}

/** The + of a group: a button, or a menu when there is more than one kind to add. */
export interface NavigatorAdd {
  readonly labelKey: string;
  readonly options?: readonly { readonly value: string; readonly labelKey: string }[];
  readonly onAdd: (value: string) => void;
}

export interface NavigatorGroup {
  readonly id: string;
  readonly titleKey: string;
  readonly items: readonly NavigatorItem[];
  readonly active?: string | undefined;
  readonly onSelect?: ((id: string) => void) | undefined;
  readonly add?: NavigatorAdd | undefined;
}

export interface NavigatorPanelProps {
  readonly groups: readonly NavigatorGroup[];
}

const Rows = ({ group }: { readonly group: NavigatorGroup }): JSX.Element => (
  <ul className="app-tree">
    {group.items.map((item) => (
      <li className="app-tree-row" data-current={item.id === group.active} key={item.id}>
        {group.onSelect === undefined ? (
          item.title
        ) : (
          <button
            aria-pressed={item.id === group.active}
            className="app-link-button"
            onClick={() => {
              group.onSelect?.(item.id);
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

const AddControl = ({ add }: { readonly add: NavigatorAdd }): JSX.Element => {
  const t = useTranslate();
  if (add.options === undefined) {
    return (
      <button
        aria-label={t(add.labelKey)}
        className="app-link-button"
        onClick={() => {
          add.onAdd("");
        }}
        title={t(add.labelKey)}
        type="button"
      >
        +
      </button>
    );
  }
  return (
    <select
      aria-label={t(add.labelKey)}
      className="app-tree-add"
      onChange={(event) => {
        const { value } = event.currentTarget;
        if (value !== "") add.onAdd(value);
      }}
      title={t(add.labelKey)}
      value=""
    >
      <option value="">+</option>
      {add.options.map((option) => (
        <option key={option.value} value={option.value}>
          {t(option.labelKey)}
        </option>
      ))}
    </select>
  );
};

export const NavigatorPanel = ({ groups }: NavigatorPanelProps): JSX.Element => {
  const t = useTranslate();
  return (
    <ul aria-label={t("panel.project")} className="app-tree">
      {groups.map((group) => (
        <li className="app-tree-group" key={group.id}>
          <span className="app-tree-row app-tree-heading">
            {t(group.titleKey)}
            <span className="app-tree-count">{group.items.length}</span>
            {group.add === undefined ? null : <AddControl add={group.add} />}
          </span>
          <Rows group={group} />
        </li>
      ))}
    </ul>
  );
};
