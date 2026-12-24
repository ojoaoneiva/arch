/**
 * The photorealistic render's card (M5C.7): how far it went and Cancelar, or why it could not
 * run. Presentational: the state comes from the 3D pane.
 */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export type PhotorealState =
  | { readonly kind: "running"; readonly done: number }
  | { readonly kind: "failed"; readonly reason: "unavailable" | "failed" };

export interface PhotorealProgressProps {
  readonly state: PhotorealState;
  readonly onCancel: () => void;
  readonly onClose: () => void;
}

export const PhotorealProgress = ({
  state,
  onCancel,
  onClose,
}: PhotorealProgressProps): JSX.Element => {
  const t = useTranslate();
  const running = state.kind === "running";
  const percent = running ? Math.round(state.done * 100) : 0;
  return (
    <div aria-label={t("view3d.photoreal")} className="app-photoreal" role="status">
      <div className="app-glass app-cut-card">
        <strong>{t("view3d.photoreal")}</strong>
        {running ? (
          <div className="app-photoreal-row">
            <progress aria-label={t("view3d.photorealProgress")} max={100} value={percent} />
            <span>{t("view3d.percent", { value: String(percent) })}</span>
            <button className="app-cut-save" onClick={onCancel} type="button">
              {t("view3d.photorealCancel")}
            </button>
          </div>
        ) : (
          <div className="app-photoreal-row">
            <span>{t(`view3d.photorealFailed.${state.reason}`)}</span>
            <button className="app-cut-save" onClick={onClose} type="button">
              {t("view3d.photorealClose")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
