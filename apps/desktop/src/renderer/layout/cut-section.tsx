/**
 * The cut plane in the 3D view's properties (M11.3, ADR-079): cutting or not, the direction,
 * the position by slider or typed, the side kept, whether the plane shows, and "Salvar como
 * corte". Presentational: the cut and its range come from the container.
 */
import type { JSX } from "react";
import { SCENE_CUT_DIRECTIONS, type SceneCut } from "@grafita/core";
import { SegmentedControl } from "@grafita/ui";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface CutSectionProps {
  /** None: the model is whole. */
  readonly cut: SceneCut | undefined;
  /** Where the plane can stand along its axis, in model millimetres. */
  readonly range: { readonly min: number; readonly max: number };
  readonly onToggle: () => void;
  readonly onChange: (patch: Partial<SceneCut>) => void;
  /** Saves the plane as a section view; absent for a horizontal cut. */
  readonly onSave?: (() => void) | undefined;
}

type Cutting = Omit<CutSectionProps, "cut" | "onToggle"> & { readonly cut: SceneCut };

const DIRECTION_KEYS = {
  longitudinal: "view3d.cutLongitudinal",
  transversal: "view3d.cutTransversal",
  horizontal: "view3d.cutHorizontal",
} as const;

const Directions = ({ cut, onChange }: Pick<Cutting, "cut" | "onChange">): JSX.Element => {
  const t = useTranslate();
  return (
    <SegmentedControl
      label={t("view3d.cutDirection")}
      onValueChange={(value) => {
        const direction = SCENE_CUT_DIRECTIONS.find((d) => d === value);
        if (direction !== undefined) onChange({ direction });
      }}
      options={SCENE_CUT_DIRECTIONS.map((d) => ({ value: d, label: t(DIRECTION_KEYS[d]) }))}
      value={cut.direction}
    />
  );
};

/** The distance typed in metres from the start of the range; Enter moves the plane. */
const Distance = ({ cut, range, onChange }: Cutting): JSX.Element => {
  const t = useTranslate();
  const shown = ((cut.position - range.min) / 1000).toFixed(2);
  const commit = (text: string): void => {
    const value = Number(text.replace(",", "."));
    if (Number.isFinite(value) && text !== shown) onChange({ position: range.min + value * 1000 });
  };
  return (
    <span className="app-input app-cut-distance">
      <input
        aria-label={t("view3d.cutDistance")}
        defaultValue={shown}
        inputMode="decimal"
        key={cut.position}
        onBlur={(event) => {
          commit(event.currentTarget.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit(event.currentTarget.value);
        }}
      />
      <span aria-hidden="true" className="app-input-unit">
        {t("view3d.metres")}
      </span>
    </span>
  );
};

const Position = (props: Cutting): JSX.Element => {
  const t = useTranslate();
  const { cut, range, onChange } = props;
  return (
    <div className="app-cut-position">
      <span>{t("view3d.cutPosition")}</span>
      <input
        aria-label={t("view3d.cutPosition")}
        max={range.max}
        min={range.min}
        onChange={(event) => {
          onChange({ position: Number(event.currentTarget.value) });
        }}
        step={10}
        type="range"
        value={cut.position}
      />
      <Distance {...props} />
    </div>
  );
};

const Controls = (props: Cutting): JSX.Element => {
  const t = useTranslate();
  const { cut, onChange, onSave } = props;
  const visible = cut.visible !== false;
  return (
    <>
      <Directions {...props} />
      <Position {...props} />
      <label className="app-check">
        <input
          checked={visible}
          onChange={() => {
            onChange({ visible: visible ? false : undefined });
          }}
          type="checkbox"
        />
        {t("view3d.cutShowPlane")}
      </label>
      <div className="app-cut-actions">
        <button
          className="app-link-button"
          onClick={() => {
            onChange({ flipped: cut.flipped === true ? undefined : true });
          }}
          type="button"
        >
          {t("view3d.cutFlip")}
        </button>
        {onSave === undefined ? null : (
          <button className="app-link-button" onClick={onSave} type="button">
            {t("view3d.cutSave")}
          </button>
        )}
      </div>
      {visible ? null : (
        <p className="app-form-note" role="note">
          {t("view3d.cutPlaneHidden")}
        </p>
      )}
    </>
  );
};

export const CutSection = ({ cut, onToggle, ...rest }: CutSectionProps): JSX.Element => {
  const t = useTranslate();
  return (
    <section aria-label={t("view3d.cut")} className="app-form-section app-cut-section">
      <h3 className="app-panel-heading">{t("view3d.cut")}</h3>
      <label className="app-check">
        <input checked={cut !== undefined} onChange={onToggle} type="checkbox" />
        {t("view3d.cutOn")}
      </label>
      {cut === undefined ? null : <Controls cut={cut} {...rest} />}
    </section>
  );
};
