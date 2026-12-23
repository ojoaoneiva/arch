/** Where the project stands (M2.7 sun study): latitude and the angle of north, in degrees. */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface ProjectSettingsProps {
  readonly latitude: number;
  readonly northDegrees: number;
  readonly onLatitude: (value: string) => void;
  readonly onNorth: (value: string) => void;
}

const NumberInput = ({
  value,
  onCommit,
}: {
  readonly value: number;
  readonly onCommit: (v: string) => void;
}): JSX.Element => (
  <input
    defaultValue={value}
    inputMode="decimal"
    key={String(value)}
    onBlur={(event) => {
      onCommit(event.currentTarget.value);
    }}
    onKeyDown={(event) => {
      if (event.key === "Enter") onCommit(event.currentTarget.value);
    }}
  />
);

export const ProjectSettings = (props: ProjectSettingsProps): JSX.Element => {
  const t = useTranslate();
  return (
    <section aria-label={t("panel.site")} className="app-properties-form">
      <h3 className="app-panel-heading">{t("panel.site")}</h3>
      <label className="app-field">
        <span>{t("panel.latitude")}</span>
        <NumberInput onCommit={props.onLatitude} value={props.latitude} />
      </label>
      <label className="app-field">
        <span>{t("panel.north")}</span>
        <NumberInput onCommit={props.onNorth} value={props.northDegrees} />
      </label>
    </section>
  );
};
