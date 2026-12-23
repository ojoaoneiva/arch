/**
 * Foot of the Navigator (design board "Navegador do projeto"): "Nova vista" opens the kinds of
 * view to add, "Prancha" adds a sheet. Presentational.
 */
import { useState, type JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { LineIcon } from "../icons/line-icon.tsx";

export interface NavigatorFooterProps {
  readonly viewOptions: readonly { readonly value: string; readonly labelKey: string }[];
  readonly onAddView: (value: string) => void;
  readonly onAddSheet: () => void;
}

const ViewMenu = ({
  options,
  onPick,
}: {
  readonly options: NavigatorFooterProps["viewOptions"];
  readonly onPick: (value: string) => void;
}): JSX.Element => {
  const t = useTranslate();
  return (
    <ul aria-label={t("panel.addView")} className="app-nav-menu" role="menu">
      {options.map((option) => (
        <li key={option.value} role="none">
          <button
            className="app-nav-menu-item"
            onClick={() => {
              onPick(option.value);
            }}
            role="menuitem"
            type="button"
          >
            {t(option.labelKey)}
          </button>
        </li>
      ))}
    </ul>
  );
};

export const NavigatorFooter = ({
  viewOptions,
  onAddView,
  onAddSheet,
}: NavigatorFooterProps): JSX.Element => {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  return (
    <div className="app-nav-footer">
      {open ? (
        <ViewMenu
          onPick={(value) => {
            setOpen(false);
            onAddView(value);
          }}
          options={viewOptions}
        />
      ) : null}
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        className="app-nav-primary"
        onClick={() => {
          setOpen((on) => !on);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
        type="button"
      >
        <LineIcon name="plus" size={13} />
        {t("panel.addView")}
        <LineIcon name="caret" size={8} />
      </button>
      <button
        aria-label={t("panel.addSheet")}
        className="app-nav-secondary"
        onClick={onAddSheet}
        title={t("panel.addSheet")}
        type="button"
      >
        <LineIcon name="sheet" size={13} />
        {t("panel.sheet")}
      </button>
    </div>
  );
};
