/**
 * "Vista criada" (design board "Vista 3D · foto", M5B.3): the notice a new 3D view leaves at the
 * bottom left, with its name, hour and projection, a button that saves it as a picture and a
 * close button. Presentational.
 */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { LineIcon } from "../icons/line-icon.tsx";

export interface SceneNoticeProps {
  readonly name: string;
  readonly detail: string;
  readonly onPicture: () => void;
  readonly onClose: () => void;
}

export const SceneNotice = ({
  name,
  detail,
  onPicture,
  onClose,
}: SceneNoticeProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div aria-live="polite" className="app-glass app-scene-notice" role="status">
      <LineIcon name="cube" size={28} strokeWidth={1.2} />
      <div className="app-scene-notice-text">
        <p className="app-scene-notice-title">{t("view3d.created")}</p>
        <p className="app-scene-notice-name">{name}</p>
        <p className="app-scene-notice-detail">{detail}</p>
        <button className="app-scene-notice-action" onClick={onPicture} type="button">
          {t("view3d.picture")}
        </button>
      </div>
      <button
        aria-label={t("view3d.closeNotice")}
        className="app-pill-button"
        onClick={onClose}
        type="button"
      >
        <LineIcon name="close" size={14} />
      </button>
    </div>
  );
};

export interface SceneSwitchProps {
  readonly scenes: readonly { readonly id: string; readonly name: string }[];
  /** The saved view shown, or undefined for the live view. */
  readonly current: string | undefined;
  readonly onPick: (id: string | undefined) => void;
}

/** "Vista 3D | Vista 3D · 01 | ...": the live view and the saved ones, top centre. */
export const SceneSwitch = ({ scenes, current, onPick }: SceneSwitchProps): JSX.Element | null => {
  const t = useTranslate();
  if (scenes.length === 0) return null;
  const options = [{ id: undefined, name: t("view3d.live") }, ...scenes];
  return (
    <div aria-label={t("view3d.scenes")} className="app-glass app-scene-switch" role="radiogroup">
      {options.map((o) => (
        <button
          aria-checked={o.id === current}
          className="app-scene-option"
          key={o.id ?? "live"}
          onClick={() => {
            onPick(o.id);
          }}
          role="radio"
          type="button"
        >
          {o.name}
        </button>
      ))}
    </div>
  );
};
