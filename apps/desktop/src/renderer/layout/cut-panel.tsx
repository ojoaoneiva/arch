/**
 * The cut plane of the 3D view (M5C.6, board "3D com plano de corte móvel"): a card with the
 * title and hint, the direction, the position slider with the distance typed beside it, and
 * "Salvar como corte", which turns the plane into a section view. Presentational: the cut and
 * its range come from the container.
 */
import type { JSX } from "react";
import { SCENE_CUT_DIRECTIONS, type SceneCut } from "@grafita/core";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface CutPanelProps {
  readonly cut: SceneCut;
  /** Where the plane can stand along its axis, in model millimetres. */
  readonly range: { readonly min: number; readonly max: number };
  readonly onChange: (cut: SceneCut) => void;
  /** Saves the plane as a section view; absent for a horizontal cut. */
  readonly onSave?: (() => void) | undefined;
}

const DIRECTION_KEYS = {
  longitudinal: "view3d.cutLongitudinal",
  transversal: "view3d.cutTransversal",
  horizontal: "view3d.cutHorizontal",
} as const;

const clamp = (value: number, { min, max }: CutPanelProps["range"]): number =>
  Math.min(Math.max(value, min), max);

const Directions = ({ cut, onChange }: Pick<CutPanelProps, "cut" | "onChange">) => {
  const t = useTranslate();
  return (
    <div aria-label={t("view3d.cutDirection")} className="app-cut-directions" role="radiogroup">
      {SCENE_CUT_DIRECTIONS.map((direction) => (
        <button
          aria-checked={cut.direction === direction}
          className="app-cut-direction"
          key={direction}
          onClick={() => {
            onChange({ ...cut, direction });
          }}
          role="radio"
          type="button"
        >
          {t(DIRECTION_KEYS[direction])}
        </button>
      ))}
    </div>
  );
};

/** The distance typed in metres from the start of the range; Enter moves the plane. */
const Distance = ({ cut, range, onChange }: Omit<CutPanelProps, "onSave">) => {
  const t = useTranslate();
  return (
    <label className="app-cut-distance">
      {t("view3d.cutPosition")}
      <input
        aria-label={t("view3d.cutDistance")}
        defaultValue={((cut.position - range.min) / 1000).toFixed(1)}
        key={cut.position}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          const value = Number(event.currentTarget.value.replace(",", "."));
          if (Number.isFinite(value))
            onChange({ ...cut, position: clamp(range.min + value * 1000, range) });
        }}
        step={0.1}
        type="number"
      />
      {t("view3d.metres")}
    </label>
  );
};

export const CutPanel = ({ cut, range, onChange, onSave }: CutPanelProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div aria-label={t("view3d.cut")} className="app-cut-panel" role="group">
      <div className="app-glass app-cut-card">
        <strong>{t("view3d.cut")}</strong>
        <span>{t("view3d.cutHint")}</span>
      </div>
      <div className="app-glass app-cut-track">
        <Directions cut={cut} onChange={onChange} />
        <input
          aria-label={t("view3d.cutPosition")}
          max={range.max}
          min={range.min}
          onChange={(event) => {
            onChange({ ...cut, position: Number(event.currentTarget.value) });
          }}
          step={50}
          type="range"
          value={cut.position}
        />
        <Distance cut={cut} onChange={onChange} range={range} />
        {onSave === undefined ? null : (
          <button className="app-cut-save" onClick={onSave} type="button">
            {t("view3d.cutSave")}
          </button>
        )}
      </div>
    </div>
  );
};
