/**
 * The environment card of the 3D view (M7.5, M7.6, M7.4): hour of the day (night included),
 * weather, wind, exposure and the live view's quality. Hour, weather, wind and exposure belong
 * to the view (saved with it); quality belongs to the machine. Presentational.
 */
import type { JSX } from "react";
import { QUALITIES, WEATHERS, type Quality } from "@grafita/render3d";
import type { View3dSettings, Weather } from "../editor/bim/view3d-options.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { hourLabel } from "./sun-dial.tsx";

export interface EnvironmentPanelProps {
  readonly settings: View3dSettings;
  readonly onChange: (patch: Partial<View3dSettings>) => void;
  readonly quality: Quality;
  readonly onQuality: (quality: Quality) => void;
  /** Goes to the late dusk of the view's month (M11.8). */
  readonly onDusk: () => void;
}

interface RangeProps {
  readonly label: string;
  readonly value: number;
  readonly text: string;
  readonly range: readonly [number, number, number];
  readonly onChange: (value: number) => void;
}

const Range = ({ label, value, text, range, onChange }: RangeProps): JSX.Element => (
  <label className="app-walk-row">
    {label}
    <input
      aria-label={label}
      max={range[1]}
      min={range[0]}
      onChange={(event) => {
        onChange(Number(event.currentTarget.value));
      }}
      step={range[2]}
      type="range"
      value={value}
    />
    {text}
  </label>
);

const Choice = <T extends string>(props: {
  readonly label: string;
  readonly value: T;
  readonly options: readonly T[];
  readonly text: (option: T) => string;
  readonly onChange: (value: T) => void;
}): JSX.Element => (
  <label className="app-walk-row">
    {props.label}
    <select
      aria-label={props.label}
      onChange={(event) => {
        props.onChange(event.currentTarget.value as T);
      }}
      value={props.value}
    >
      {props.options.map((option) => (
        <option key={option} value={option}>
          {props.text(option)}
        </option>
      ))}
    </select>
  </label>
);

/** The hour, the weather, the wind and the exposure: saved with the view. */
const Conditions = ({
  settings,
  onChange,
}: Pick<EnvironmentPanelProps, "settings" | "onChange">): JSX.Element => {
  const t = useTranslate();
  const wind = settings.wind ?? 0;
  const exposure = settings.exposure ?? 0;
  return (
    <>
      <Range
        label={t("view3d.environment.hour")}
        onChange={(hour) => {
          onChange({ hour });
        }}
        range={[0, 24, 0.25]}
        text={hourLabel(settings.hour)}
        value={settings.hour}
      />
      <Choice<Weather>
        label={t("view3d.environment.weather")}
        onChange={(weather) => {
          onChange({ weather });
        }}
        options={WEATHERS}
        text={(w) => t(`view3d.environment.weathers.${w}`)}
        value={settings.weather ?? "clear"}
      />
      <Range
        label={t("view3d.environment.wind")}
        onChange={(value) => {
          onChange({ wind: value });
        }}
        range={[0, 1, 0.05]}
        text={t("view3d.percent", { value: String(Math.round(wind * 100)) })}
        value={wind}
      />
      <Range
        label={t("view3d.environment.exposure")}
        onChange={(value) => {
          onChange({ exposure: value });
        }}
        range={[-3, 3, 0.25]}
        text={t("view3d.environment.stops", { value: exposure.toFixed(2) })}
        value={exposure}
      />
    </>
  );
};

/** What is lit and what moves (M11.6, M11.13). */
const Effects = ({
  settings,
  onChange,
}: Pick<EnvironmentPanelProps, "settings" | "onChange">): JSX.Element => {
  const t = useTranslate();
  const lamps = settings.lamps ?? 1;
  return (
    <>
      <Range
        label={t("view3d.environment.lamps")}
        onChange={(value) => {
          onChange({ lamps: value });
        }}
        range={[0, 4, 0.1]}
        text={t("view3d.percent", { value: String(Math.round(lamps * 100)) })}
        value={lamps}
      />
      <label className="app-walk-row">
        {t("view3d.environment.stillWater")}
        <input
          checked={settings.stillWater === true}
          onChange={(event) => {
            onChange({ stillWater: event.currentTarget.checked ? true : undefined });
          }}
          type="checkbox"
        />
      </label>
    </>
  );
};

export const EnvironmentPanel = (props: EnvironmentPanelProps): JSX.Element => {
  const t = useTranslate();
  const { settings, onChange } = props;
  return (
    <div
      aria-label={t("view3d.environment.title")}
      className="app-glass app-environment-panel"
      role="group"
    >
      <strong>{t("view3d.environment.title")}</strong>
      <button className="app-environment-dusk" onClick={props.onDusk} type="button">
        {t("view3d.environment.dusk")}
      </button>
      <Conditions onChange={onChange} settings={settings} />
      <Effects onChange={onChange} settings={settings} />
      <Choice<Quality>
        label={t("view3d.environment.quality")}
        onChange={props.onQuality}
        options={QUALITIES}
        text={(q) => t(`view3d.environment.qualities.${q}`)}
        value={props.quality}
      />
      {settings.style === "realistic" ? null : <p>{t("view3d.environment.hint")}</p>}
    </div>
  );
};
