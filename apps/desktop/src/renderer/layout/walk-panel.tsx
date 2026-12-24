/**
 * The walk card of the 3D view (M7.2): while walking, the controls in one glance, the eye
 * height, free flight and the way back to the orbit. Presentational: the navigation settings
 * come from the container.
 */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface WalkSettings {
  readonly mode: "orbit" | "walk";
  /** Eye above the floor, millimetres. */
  readonly height: number;
  readonly fly: boolean;
}

export const INITIAL_WALK: WalkSettings = { mode: "orbit", height: 1600, fly: false };
export const EYE_RANGE = { min: 800, max: 2500 } as const;

export interface WalkPanelProps {
  readonly walk: WalkSettings;
  readonly onChange: (patch: Partial<WalkSettings>) => void;
}

const HELP = ["move", "look", "run", "height", "speed", "exit"] as const;

export const WalkPanel = ({ walk, onChange }: WalkPanelProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div aria-label={t("view3d.walk.title")} className="app-glass app-walk-panel" role="group">
      <strong>{t("view3d.walk.title")}</strong>
      <ul className="app-walk-help">
        {HELP.map((key) => (
          <li key={key}>{t(`view3d.walk.help.${key}`)}</li>
        ))}
      </ul>
      <label className="app-walk-row">
        {t("view3d.walk.height")}
        <input
          aria-label={t("view3d.walk.height")}
          max={EYE_RANGE.max}
          min={EYE_RANGE.min}
          onChange={(event) => {
            onChange({ height: Number(event.currentTarget.value) });
          }}
          step={50}
          type="range"
          value={walk.height}
        />
        {t("view3d.walk.metres", { value: (walk.height / 1000).toFixed(2) })}
      </label>
      <label className="app-walk-row">
        <input
          checked={walk.fly}
          onChange={(event) => {
            onChange({ fly: event.currentTarget.checked });
          }}
          type="checkbox"
        />
        {t("view3d.walk.fly")}
      </label>
      <button
        className="app-cut-save"
        onClick={() => {
          onChange({ mode: "orbit" });
        }}
        type="button"
      >
        {t("view3d.walk.orbit")}
      </button>
    </div>
  );
};
