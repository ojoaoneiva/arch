/**
 * The architectural render's presets (M7.10): Rascunho, Padrão, Alto and Ultra, each with its
 * size and what it costs. Presentational: the bar opens it and starts the chosen render.
 */
import type { JSX } from "react";
import { PRESETS, RENDER_PRESETS, type RenderPreset } from "@grafita/render3d";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface RenderMenuProps {
  readonly onPick: (preset: RenderPreset) => void;
}

export const RenderMenu = ({ onPick }: RenderMenuProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div aria-label={t("view3d.render.menu")} className="app-menu" role="menu">
      <p className="app-menu-heading">{t("view3d.render.menu")}</p>
      {RENDER_PRESETS.map((preset) => (
        <button
          className="app-menu-item"
          key={preset}
          onClick={() => {
            onPick(preset);
          }}
          role="menuitem"
          type="button"
        >
          <span className="app-menu-check" />
          {t(`view3d.render.${preset}`, {
            width: String(PRESETS[preset].width),
            height: String(PRESETS[preset].height),
          })}
        </button>
      ))}
    </div>
  );
};
