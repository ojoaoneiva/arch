/**
 * The minimal bar of the 3D view (doc 08): perspective or axonometric, the display style, the
 * sun on or off and its month and hour. Presentational: settings come from the container.
 */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";
import type { View3dSettings } from "../editor/bim/view3d-options.ts";

export interface View3dBarProps {
  readonly settings: View3dSettings;
  readonly onChange: (patch: Partial<View3dSettings>) => void;
}

const Choice = <T extends string>({
  label,
  value,
  options,
  onPick,
}: {
  readonly label: string;
  readonly value: T;
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly onPick: (value: T) => void;
}): JSX.Element => (
  <label className="app-field app-field-inline">
    <span>{label}</span>
    <select
      onChange={(event) => {
        onPick(event.currentTarget.value as T);
      }}
      value={value}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);

/** Sun on or off, and the month and hour it is drawn for. */
const SunControls = ({ settings, onChange }: View3dBarProps): JSX.Element => {
  const t = useTranslate();
  return (
    <>
      <label className="app-field app-field-inline">
        <input
          checked={settings.sun}
          onChange={(event) => {
            onChange({ sun: event.currentTarget.checked });
          }}
          type="checkbox"
        />
        <span>{t("view3d.sun")}</span>
      </label>
      <label className="app-field app-field-inline">
        <span>{t("view3d.month", { month: String(settings.month) })}</span>
        <input
          disabled={!settings.sun}
          max={12}
          min={1}
          onChange={(event) => {
            onChange({ month: Number(event.currentTarget.value) });
          }}
          type="range"
          value={settings.month}
        />
      </label>
      <label className="app-field app-field-inline">
        <span>{t("view3d.hour", { hour: String(settings.hour) })}</span>
        <input
          disabled={!settings.sun}
          max={18}
          min={6}
          onChange={(event) => {
            onChange({ hour: Number(event.currentTarget.value) });
          }}
          step={0.5}
          type="range"
          value={settings.hour}
        />
      </label>
    </>
  );
};

export const View3dBar = ({ settings, onChange }: View3dBarProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div aria-label={t("view3d.bar")} className="app-view3d-bar" role="toolbar">
      <Choice
        label={t("view3d.projection")}
        onPick={(projection) => {
          onChange({ projection });
        }}
        options={[
          { value: "perspective", label: t("view3d.perspective") },
          { value: "orthographic", label: t("view3d.axonometric") },
        ]}
        value={settings.projection}
      />
      <Choice
        label={t("view3d.style")}
        onPick={(style) => {
          onChange({ style });
        }}
        options={[
          { value: "porcelain", label: t("view3d.porcelain") },
          { value: "shaded", label: t("view3d.shaded") },
          { value: "wireframe", label: t("view3d.wireframe") },
        ]}
        value={settings.style}
      />
      <SunControls onChange={onChange} settings={settings} />
    </div>
  );
};
