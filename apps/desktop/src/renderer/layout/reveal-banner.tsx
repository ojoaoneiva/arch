/**
 * The mode that shows what a view hides (M11.5): a thin frame in the colour of the hidden
 * elements and one bar with the only actions there are, on the selection or on all of them.
 */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface RevealBannerProps {
  readonly count: number;
  /** What the selection can do: be shown again, be hidden, or nothing when empty. */
  readonly action: "show" | "hide" | undefined;
  readonly onAction: () => void;
  readonly onShowAll: () => void;
  readonly onLeave: () => void;
}

export const RevealBanner = (props: RevealBannerProps): JSX.Element => {
  const t = useTranslate();
  const { count, action } = props;
  return (
    <>
      <div aria-hidden="true" className="app-reveal-frame" />
      <div aria-label={t("conceal.mode")} className="app-reveal-banner" role="group">
        <span role="status">{t("conceal.count", { n: String(count) })}</span>
        {action === undefined ? null : (
          <button className="app-reveal-main" onClick={props.onAction} type="button">
            {t(action === "show" ? "conceal.unhide" : "conceal.hide")}
          </button>
        )}
        {count === 0 ? null : (
          <button onClick={props.onShowAll} type="button">
            {t("conceal.unhideAll")}
          </button>
        )}
        <button onClick={props.onLeave} type="button">
          {t("conceal.leave")}
        </button>
      </div>
    </>
  );
};
