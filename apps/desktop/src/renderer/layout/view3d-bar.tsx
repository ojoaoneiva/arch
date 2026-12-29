/**
 * The chrome of the 3D view (design boards "Vista 3D", "Vista 3D · sol", M5B.19): one glass bar
 * top left, close and expand | projection and style menu, sun | save the view (Câmera). The sun
 * button shows the sun dial (sun-dial.tsx). Presentational:
 * settings come from the container.
 */
import type { LevelId } from "@grafita/core";
import { useState, type JSX } from "react";
import { maquetteKind, type View3dSettings } from "../editor/bim/view3d-options.ts";
import type { RenderPreset } from "@grafita/render3d";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { LineIcon } from "../icons/line-icon.tsx";
import type { FormField } from "./form-field.ts";
import { RenderMenu } from "./render-menu.tsx";
import type { View3dBarProps } from "./view3d-bar-props.ts";
import { StyleMenu } from "./view3d-style-menu.tsx";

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
        {maquetteKind(props.settings.style) === undefined ? null : (
          <GlassButton
            icon="maquette"
            label={t("view3d.maquetteCamera")}
            onClick={() => {
              props.onMaquette(props.settings.lens === undefined);
            }}
            pressed={props.settings.lens !== undefined}
          />
        )}
        <SceneButtons {...props} />
        <span aria-hidden className="app-glass-divider" />
        <GlassButton icon="camera" label={t("view3d.photo")} onClick={props.onPhoto} />
        <RenderButtons menu={menu} onMenu={setMenu} onRender={props.onRender} />
      </div>
      {menu === "style" ? <StyleMenu {...props} /> : null}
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
