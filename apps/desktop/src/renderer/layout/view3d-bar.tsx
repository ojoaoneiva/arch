/**
 * The chrome of the 3D view (design boards "Vista 3D", "Vista 3D · sol", M5B.19): one glass bar
 * top left, close and expand | projection and style menu, sun | save the view (Câmera). The sun
 * button shows the sun dial (sun-dial.tsx). Presentational:
 * settings come from the container.
 */
import { useState, type JSX } from "react";
import {
  EXPLODE_GAP,
  type Projection,
  type Style3d,
  type View3dSettings,
} from "../editor/bim/view3d-options.ts";
import type { RenderPreset } from "@grafita/render3d";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { LineIcon } from "../icons/line-icon.tsx";
import { RenderMenu } from "./render-menu.tsx";

export interface View3dBarProps {
  readonly settings: View3dSettings;
  readonly onChange: (patch: Partial<View3dSettings>) => void;
  /** The 3D view fills the workspace (else it is beside the plan). */
  readonly full: boolean;
  readonly onClose: () => void;
  readonly onExpand: () => void;
  /** Câmera: saves the view as it is (M5B.3). */
  readonly onPhoto: () => void;
  /** The sun dial and hour bar are shown (M5B.4). */
  readonly sunOpen: boolean;
  readonly onSun: (open: boolean) => void;
  /** Shows or takes away the cut plane (M5C.6). */
  readonly onCut: () => void;
  /** Starts a render: an architectural preset (M7.10) or fotorrealista (path traced, M5C.7). */
  readonly onRender: (level: RenderPreset | "photoreal") => void;
  /** The environment card: hour, weather, wind, exposure, quality (M7.5, M7.6). */
  readonly environmentOpen: boolean;
  readonly onEnvironment: (open: boolean) => void;
  /** Walking through the model (M7.2) instead of orbiting it. */
  readonly walking: boolean;
  readonly onWalk: () => void;
}

const PROJECTIONS: readonly { readonly value: Projection; readonly key: string }[] = [
  { value: "orthographic", key: "view3d.axonometric" },
  { value: "perspective", key: "view3d.perspective" },
];
const STYLES: readonly { readonly value: Style3d; readonly key: string }[] = [
  { value: "grey", key: "view3d.grey" },
  { value: "model-paper", key: "view3d.modelPaper" },
  { value: "model-wood", key: "view3d.modelWood" },
  { value: "realistic", key: "view3d.realistic" },
  { value: "wireframe", key: "view3d.wireframe" },
];

/** Pavimentos juntos or explodidos (M5C.10). */
const LEVEL_MODES = [
  { exploded: false, key: "view3d.levelsTogether" },
  { exploded: true, key: "view3d.levelsExploded" },
] as const;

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
      <hr className="app-menu-divider" />
      <p className="app-menu-heading">{t("view3d.levels")}</p>
      {LEVEL_MODES.map((m) => (
        <Item
          checked={(settings.explode !== undefined) === m.exploded}
          key={m.key}
          label={t(m.key)}
          onPick={() => {
            onChange({ explode: m.exploded ? EXPLODE_GAP : undefined });
          }}
        />
      ))}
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

type Menu = "style" | "render" | undefined;

/** The architectural render's presets (M7.10) and render fotorrealista (path traced, M5C.7). */
const RenderButtons = ({
  onRender,
  menu,
  onMenu,
}: Pick<View3dBarProps, "onRender"> & { menu: Menu; onMenu: (menu: Menu) => void }) => {
  const t = useTranslate();
  return (
    <>
      <GlassButton
        expanded={menu === "render"}
        icon="landscape"
        label={t("view3d.renderRealistic")}
        onClick={() => {
          onMenu(menu === "render" ? undefined : "render");
        }}
      />
      <GlassButton
        icon="render"
        label={t("view3d.photoreal")}
        onClick={() => {
          onRender("photoreal");
        }}
      />
    </>
  );
};

/** Walk, sun and cut: how the scene is looked at. */
const SceneButtons = (props: View3dBarProps): JSX.Element => {
  const t = useTranslate();
  return (
    <>
      <GlassButton
        icon="walk"
        label={t("view3d.navigate")}
        onClick={props.onWalk}
        pressed={props.walking}
      />
      <GlassButton
        icon="sun"
        label={t("view3d.sun")}
        onClick={() => {
          props.onSun(!props.sunOpen);
        }}
        pressed={props.sunOpen}
      />
      <GlassButton
        icon="section"
        label={t("view3d.cut")}
        onClick={props.onCut}
        pressed={props.settings.cut !== undefined}
      />
      <GlassButton
        icon="cloud"
        label={t("view3d.environment.title")}
        onClick={() => {
          props.onEnvironment(!props.environmentOpen);
        }}
        pressed={props.environmentOpen}
      />
    </>
  );
};

export const View3dBar = (props: View3dBarProps): JSX.Element => {
  const t = useTranslate();
  const { settings, onChange } = props;
  const [menu, setMenu] = useState<Menu>(undefined);
  return (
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
          expanded={menu === "style"}
          icon="projection"
          label={t("view3d.styleMenu")}
          onClick={() => {
            setMenu((open) => (open === "style" ? undefined : "style"));
          }}
        />
        <SceneButtons {...props} />
        <span aria-hidden className="app-glass-divider" />
        <GlassButton icon="camera" label={t("view3d.photo")} onClick={props.onPhoto} />
        <RenderButtons menu={menu} onMenu={setMenu} onRender={props.onRender} />
      </div>
      {menu === "style" ? <StyleMenu onChange={onChange} settings={settings} /> : null}
      {menu === "render" ? (
        <RenderMenu
          onPick={(preset) => {
            setMenu(undefined);
            props.onRender(preset);
          }}
        />
      ) : null}
    </div>
  );
};
