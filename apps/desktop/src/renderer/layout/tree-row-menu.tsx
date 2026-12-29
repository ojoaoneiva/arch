/**
 * The Navigator row's own controls (design "Navegador do projeto", M5B.5): a "…" button that
 * shows on hover and opens Renomear, Duplicar and Excluir, and the field that renames a row
 * in place (Enter keeps, Esc or leaving cancels). Presentational.
 */
import { useCallback, useRef, useState, type JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { LineIcon } from "../icons/line-icon.tsx";
import { useDismiss } from "./use-dismiss.ts";

export type RowAction = "isolate" | "rename" | "duplicate" | "remove";

export interface RowMenuProps {
  readonly label: string;
  readonly actions: readonly RowAction[];
  readonly onAction: (action: RowAction) => void;
}

export const RowMenu = ({ label, actions, onAction }: RowMenuProps): JSX.Element | null => {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => {
    setOpen(false);
  }, []);
  useDismiss(ref, open, close);
  if (actions.length === 0) return null;
  return (
    <div className="app-nav-more" ref={ref}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={t("panel.rowMenu", { name: label })}
        className="app-nav-add"
        onClick={() => {
          setOpen((o) => !o);
        }}
        type="button"
      >
        <LineIcon name="more" size={14} strokeWidth={2.4} />
      </button>
      {open ? (
        <div className="app-menu app-nav-menu" role="menu">
          {actions.map((action) => (
            <button
              className="app-menu-item"
              key={action}
              onClick={() => {
                setOpen(false);
                onAction(action);
              }}
              role="menuitem"
              type="button"
            >
              {t(`panel.row.${action}`)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export interface RenameFieldProps {
  readonly initial: string;
  readonly onDone: (name: string | undefined) => void;
}

export const RenameField = ({ initial, onDone }: RenameFieldProps): JSX.Element => {
  const t = useTranslate();
  const [value, setValue] = useState(initial);
  return (
    <input
      aria-label={t("panel.row.rename")}
      autoFocus
      className="app-nav-rename"
      onBlur={() => {
        onDone(undefined);
      }}
      onChange={(event) => {
        setValue(event.currentTarget.value);
      }}
      onFocus={(event) => {
        event.currentTarget.select();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") onDone(value);
        if (event.key === "Escape") {
          event.stopPropagation();
          onDone(undefined);
        }
      }}
      value={value}
    />
  );
};
