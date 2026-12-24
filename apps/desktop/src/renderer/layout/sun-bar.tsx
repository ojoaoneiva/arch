/**
 * The sun's hour (00:00 to 24:00, night included since M7.5), month and shadows along the bottom of the 3D view, under the
 * dial's caption (M2.7, M5B.4). Presentational.
 */
import type { JSX } from "react";
import type { View3dSettings } from "../editor/bim/view3d-options.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { hourLabel } from "./sun-dial.tsx";

interface SunBarProps {
  readonly settings: View3dSettings;
  readonly onChange: (patch: Partial<View3dSettings>) => void;
}

/** The hour of the sun over the whole day, and its month. */
export const SunBar = ({ settings, onChange }: SunBarProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div className="app-sun-bar">
      <p className="app-sun-caption">
        {t("view3d.sunCaption", { hour: hourLabel(settings.hour) })}
      </p>
      <div className="app-glass app-sun-track">
        <span>00:00</span>
        <input
          aria-label={t("view3d.hour", { hour: hourLabel(settings.hour) })}
          max={24}
          min={0}
          onChange={(event) => {
            onChange({ hour: Number(event.currentTarget.value) });
          }}
          step={0.5}
          type="range"
          value={settings.hour}
        />
        <span>24:00</span>
        <label className="app-sun-shadows">
          <input
            checked={settings.sun}
            onChange={(event) => {
              onChange({ sun: event.currentTarget.checked });
            }}
            type="checkbox"
          />
          {t("view3d.shadows")}
        </label>
        <input
          disabled={!settings.sun}
          aria-label={t("view3d.month", { month: String(settings.month) })}
          className="app-sun-month"
          max={12}
          min={1}
          onChange={(event) => {
            onChange({ month: Number(event.currentTarget.value) });
          }}
          type="range"
          value={settings.month}
        />
      </div>
    </div>
  );
};
