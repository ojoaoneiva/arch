/**
 * The view cube of the 3D view (design board "Vista 3D"): three faces (top, front, right) and
 * the compass ring around them; a face or a cardinal point turns the camera to that standard
 * view, the centre goes back to the isometric one. Presentational.
 */
import type { ViewPreset } from "@grafita/render3d";
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface ViewCubeProps {
  readonly onPreset: (preset: ViewPreset) => void;
}

const FACES = ["top", "front", "right"] as const;
/** Looking from the south shows the front; from the north, the back. */
const COMPASS = [
  { point: "north", preset: "back" },
  { point: "south", preset: "front" },
  { point: "east", preset: "right" },
  { point: "west", preset: "left" },
] as const;

export const ViewCube = ({ onPreset }: ViewCubeProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div aria-label={t("view3d.presets")} className="app-view-cube" role="group">
      {COMPASS.map((c) => (
        <button
          aria-label={t(`view3d.from.${c.point}`)}
          className="app-cube-point"
          data-point={c.point}
          key={c.point}
          onClick={() => {
            onPreset(c.preset);
          }}
          title={t(`view3d.from.${c.point}`)}
          type="button"
        >
          {t(`view3d.point.${c.point}`)}
        </button>
      ))}
      <div className="app-cube">
        {FACES.map((face) => (
          <button
            className="app-cube-face"
            data-face={face}
            key={face}
            onClick={() => {
              onPreset(face);
            }}
            type="button"
          >
            {t(`view3d.preset.${face}`)}
          </button>
        ))}
        <button
          aria-label={t("view3d.preset.iso")}
          className="app-cube-home"
          onClick={() => {
            onPreset("iso");
          }}
          title={t("view3d.preset.iso")}
          type="button"
        />
      </div>
    </div>
  );
};
