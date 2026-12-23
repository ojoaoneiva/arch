/**
 * The chrome of the 3D view (design boards "Vista 3D", "Vista 3D · sol", M5B.19): one glass bar
 * top left, close and expand | projection and style menu, sun | photograph the view, and the
 * sun's hour, month and shadows along the bottom while the sun button is on. Presentational:
 * settings come from the container.
 */
import { useState, type JSX } from "react";
import type { Projection, Style3d, View3dSettings } from "../editor/bim/view3d-options.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { LineIcon } from "../icons/line-icon.tsx";

export interface View3dBarProps {
  readonly settings: View3dSettings;
  readonly onChange: (patch: Partial<View3dSettings>) => void;
  /** The 3D view fills the workspace (else it is beside the plan). */
  readonly full: boolean;
  readonly onClose: () => void;
  readonly onExpand: () => void;
  /** Saves a picture of the view as it is drawn. */
  readonly onPhoto: () => void;
}

const PROJECTIONS: readonly { readonly value: Projection; readonly key: string }[] = [
  { value: "orthographic", key: "view3d.axonometric" },
  { value: "perspective", key: "view3d.perspective" },
];
const STYLES: readonly { readonly value: Style3d; readonly key: string }[] = [
  { value: "porcelain", key: "view3d.porcelain" },
  { value: "shaded", key: "view3d.shaded" },
  { value: "wireframe", key: "view3d.wireframe" },
];

interface ItemProps {
  readonly label: string;
  readonly checked: boolean;
  readonly onPick: () => void;
}

const Item = ({ label, checked, onPick }: ItemProps): JSX.Element => (
  <button
    aria-checked={checked}
    className="app-menu-item"
    onClick={onPick}
    role="menuitemradio"
    type="button"
  >
    <span className="app-menu-check">{checked ? <LineIcon name="check" size={13} /> : null}</span>
    {label}
  </button>
);

const StyleMenu = ({ settings, onChange }: Pick<View3dBarProps, "settings" | "onChange">) => {
  const t = useTranslate();
  return (
    <div aria-label={t("view3d.styleMenu")} className="app-menu" role="menu">
      <p className="app-menu-heading">{t("view3d.projection")}</p>
      {PROJECTIONS.map((p) => (
        <Item
          checked={settings.projection === p.value}
          key={p.value}
          label={t(p.key)}
          onPick={() => {
            onChange({ projection: p.value });
          }}
        />
      ))}
      <hr className="app-menu-divider" />
      <p className="app-menu-heading">{t("view3d.style")}</p>
      {STYLES.map((s) => (
        <Item
          checked={settings.style === s.value}
          key={s.value}
          label={t(s.key)}
          onPick={() => {
            onChange({ style: s.value });
          }}
        />
      ))}
    </div>
  );
};

const hourLabel = (hour: number): string =>
  `${String(Math.floor(hour)).padStart(2, "0")}:${hour % 1 === 0 ? "00" : "30"}`;

/** The hour of the sun, 06:00 to 18:00, and its month. */
const SunBar = ({ settings, onChange }: Pick<View3dBarProps, "settings" | "onChange">) => {
  const t = useTranslate();
  return (
    <div className="app-sun-bar">
      <p className="app-sun-caption">
        {t("view3d.sunCaption", { hour: hourLabel(settings.hour) })}
      </p>
      <div className="app-glass app-sun-track">
        <span>06:00</span>
        <input
          aria-label={t("view3d.hour", { hour: hourLabel(settings.hour) })}
          max={18}
          min={6}
          onChange={(event) => {
            onChange({ hour: Number(event.currentTarget.value) });
          }}
          step={0.5}
          type="range"
          value={settings.hour}
        />
        <span>18:00</span>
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

interface GlassButtonProps {
  readonly label: string;
  readonly icon: Parameters<typeof LineIcon>[0]["name"];
  readonly onClick: () => void;
  readonly pressed?: boolean;
  readonly expanded?: boolean;
}

const GlassButton = ({ label, icon, onClick, pressed, expanded }: GlassButtonProps) => (
  <button
    aria-expanded={expanded}
    aria-label={label}
    aria-pressed={pressed}
    className="app-pill-button"
    onClick={onClick}
    title={label}
    type="button"
  >
    <LineIcon name={icon} size={16} />
  </button>
);

export const View3dBar = (props: View3dBarProps): JSX.Element => {
  const t = useTranslate();
  const { settings, onChange } = props;
  const [menu, setMenu] = useState(false);
  const [sunOpen, setSunOpen] = useState(false);
  return (
    <>
      <div aria-label={t("view3d.bar")} className="app-view3d-bar" role="toolbar">
        <div className="app-glass">
          <GlassButton icon="close" label={t("view3d.close")} onClick={props.onClose} />
          <GlassButton
            icon={props.full ? "collapse" : "expand"}
            label={t("view3d.expand")}
            onClick={props.onExpand}
            pressed={props.full}
          />
          <span aria-hidden className="app-glass-divider" />
          <GlassButton
            expanded={menu}
            icon="projection"
            label={t("view3d.styleMenu")}
            onClick={() => {
              setMenu((open) => !open);
            }}
          />
          <GlassButton
            icon="sun"
            label={t("view3d.sun")}
            onClick={() => {
              setSunOpen((open) => !open);
            }}
            pressed={sunOpen}
          />
          <span aria-hidden className="app-glass-divider" />
          <GlassButton icon="camera" label={t("view3d.photo")} onClick={props.onPhoto} />
        </div>
        {menu ? <StyleMenu onChange={onChange} settings={settings} /> : null}
      </div>
      {sunOpen ? <SunBar onChange={onChange} settings={settings} /> : null}
    </>
  );
};
