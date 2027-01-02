/** The menu of a right click on a drawing or on the 3D view (M11.4). Presentational. */
import { useRef, type JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { useDismiss } from "./use-dismiss.ts";

export interface CanvasMenuItem {
  readonly labelKey: string;
  readonly shortcut?: string | undefined;
  readonly run: () => void;
}

export interface CanvasMenuProps {
  /** Where the pointer was, in the pane's pixels. */
  readonly at: { readonly x: number; readonly y: number };
  readonly items: readonly CanvasMenuItem[];
  readonly onClose: () => void;
}

export const CanvasMenu = ({ at, items, onClose }: CanvasMenuProps): JSX.Element => {
  const t = useTranslate();
  const ref = useRef<HTMLDivElement | null>(null);
  useDismiss(ref, true, onClose);
  // CSSOM, not a style attribute: allowed by the CSP.
  const place = (element: HTMLDivElement | null): void => {
    ref.current = element;
    element?.style.setProperty("left", `${String(at.x)}px`);
    element?.style.setProperty("top", `${String(at.y)}px`);
  };
  return (
    <div
      aria-label={t("conceal.menu")}
      className="app-menu app-canvas-menu"
      ref={place}
      role="menu"
    >
      {items.map(({ labelKey, shortcut, run }) => (
        <button
          className="app-menu-item"
          key={labelKey}
          onClick={() => {
            onClose();
            run();
          }}
          role="menuitem"
          type="button"
        >
          <span>{t(labelKey)}</span>
          {shortcut === undefined ? null : <kbd>{shortcut}</kbd>}
        </button>
      ))}
    </div>
  );
};
