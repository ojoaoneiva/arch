/**
 * The style menu of the 3D view (M5B.19, M10): projection, style, the colour of Monocromático
 * and the levels. Presentational: settings come from the container.
 */
import type { JSX } from "react";
import {
  EXPLODE_GAP,
  type Projection,
  type Style3d,
  linksShown,
  type View3dSettings,
} from "../editor/bim/view3d-options.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { LineIcon } from "../icons/line-icon.tsx";
import { PropertiesForm } from "./properties-form.tsx";
import type { View3dBarProps } from "./view3d-bar-props.ts";

const PROJECTIONS: readonly { readonly value: Projection; readonly key: string }[] = [
  { value: "orthographic", key: "view3d.axonometric" },
  { value: "perspective", key: "view3d.perspective" },
];
const STYLES: readonly { readonly value: Style3d; readonly key: string }[] = [
  { value: "grey", key: "view3d.grey" },
  { value: "model-paper", key: "view3d.modelPaper" },
  { value: "model-wood", key: "view3d.modelWood" },
  { value: "white", key: "view3d.white" },
  { value: "brutalist", key: "view3d.brutalist" },
  { value: "garden", key: "view3d.garden" },
  { value: "monochrome", key: "view3d.monochrome" },
  { value: "realistic", key: "view3d.realistic" },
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

export type StyleMenuProps = Pick<
  View3dBarProps,
  "settings" | "onChange" | "levels" | "currentLevel" | "onIsolate" | "ink" | "onInk"
>;

/**
 * What a style brings when it is picked: Jardim has no shadow on the ground unless the sun is
 * turned on again (docs/14 section 18.4).
 */
const picked = (style: Style3d): Partial<View3dSettings> =>
  style === "garden" ? { style, sun: false } : { style };

/** The lines between exploded levels (M10.28), on or off. */
const LinksItem = ({
  settings,
  onChange,
}: Pick<StyleMenuProps, "settings" | "onChange">): JSX.Element => {
  const t = useTranslate();
  const shown = linksShown(settings);
  return (
    <div className="app-menu-levels">
      <button
        aria-checked={shown}
        className="app-menu-item"
        onClick={() => {
          onChange({ links: !shown });
        }}
        role="menuitemcheckbox"
        type="button"
      >
        <span className="app-menu-check">{shown ? <LineIcon name="check" size={13} /> : null}</span>
        {t("view3d.levelLinks")}
      </button>
    </div>
  );
};

/** Pavimentos: together, exploded (M5C.10) or one alone, chosen in the list (M10.20). */
const LevelItems = (props: StyleMenuProps): JSX.Element => {
  const { settings, onChange, levels, currentLevel, onIsolate } = props;
  const t = useTranslate();
  const alone = levels.find((level) => level.id === settings.level);
  const exploded = alone === undefined && settings.explode !== undefined;
  return (
    <>
      <p className="app-menu-heading">{t("view3d.levels")}</p>
      <Item
        checked={alone === undefined && !exploded}
        label={t("view3d.levelsTogether")}
        onPick={() => {
          onChange({ explode: undefined, level: undefined });
        }}
      />
      <Item
        checked={exploded}
        label={t("view3d.levelsExploded")}
        onPick={() => {
          onChange({ explode: EXPLODE_GAP, level: undefined });
        }}
      />
      {exploded ? <LinksItem onChange={onChange} settings={settings} /> : null}
      <Item
        checked={alone !== undefined}
        label={t("view3d.levelIsolated")}
        onPick={() => {
          onIsolate(alone?.id ?? currentLevel);
        }}
      />
      {alone === undefined ? null : (
        <div className="app-menu-levels">
          {levels.map((level) => (
            <Item
              checked={level.id === alone.id}
              key={level.id}
              label={level.name}
              onPick={() => {
                onIsolate(level.id);
              }}
            />
          ))}
        </div>
      )}
    </>
  );
};

export const StyleMenu = (props: StyleMenuProps): JSX.Element => {
  const { settings, onChange } = props;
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
            onChange(picked(s.value));
          }}
        />
      ))}
      {settings.style === "monochrome" ? (
        <div className="app-menu-ink">
          <PropertiesForm fields={props.ink} onChange={props.onInk} />
        </div>
      ) : null}
      <hr className="app-menu-divider" />
      <LevelItems {...props} />
    </div>
  );
};
