/**
 * "Ocultos: 3" and an eye in a view's properties (M11.5, ADR-080): how many elements the view
 * hides, and the switch that shows them in colour. Presentational.
 */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { LineIcon } from "../icons/line-icon.tsx";

export interface HiddenRowProps {
  readonly count: number;
  readonly revealing: boolean;
  readonly onReveal: (on: boolean) => void;
}

export const HiddenRow = ({ count, revealing, onReveal }: HiddenRowProps): JSX.Element => {
  const t = useTranslate();
  const label = t("conceal.show");
  return (
    <div className="app-hidden-row">
      <span>{t("conceal.count", { n: String(count) })}</span>
      <button
        aria-label={label}
        aria-pressed={revealing}
        className="app-hidden-eye"
        onClick={() => {
          onReveal(!revealing);
        }}
        title={label}
        type="button"
      >
        <LineIcon name="eye" size={15} />
      </button>
    </div>
  );
};
