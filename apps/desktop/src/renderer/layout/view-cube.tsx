/**
 * The view cube of the 3D view (design board "Vista 3D", M5B.19): a cube of six faces and the
 * compass ring under it, turned with the camera so they show the model from the same side as
 * the view. A face or a cardinal point turns the camera to that standard view, the centre
 * button goes back to the isometric one. Presentational: the container writes the turn
 * (a CSS matrix from render3d's cubeMatrix) into `turnRef` on every frame, without re-rendering.
 */
import type { ViewPreset } from "@grafita/render3d";
import type { JSX, Ref } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface ViewCubeProps {
  readonly onPreset: (preset: ViewPreset) => void;
  /** The element the container turns with `transform: matrix3d(...)`. */
  readonly turnRef?: Ref<HTMLDivElement>;
}

/** Faces placed in the cube's frame (x east, y south, z up); bottom has no standard view. */
const FACES = ["top", "front", "back", "right", "left"] as const;
/** Looking from the south shows the front; from the north, the back. */
const COMPASS = [
  { point: "north", preset: "back" },
  { point: "south", preset: "front" },
  { point: "east", preset: "right" },
  { point: "west", preset: "left" },
] as const;

/** Formats render3d's column-major matrix for CSS. */
export const cubeTransform = (matrix: readonly number[]): string =>
  `matrix3d(${matrix.map((v) => String(Math.round(v * 1e5) / 1e5)).join(",")})`;

export const ViewCube = ({ onPreset, turnRef }: ViewCubeProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div aria-label={t("view3d.presets")} className="app-view-cube" role="group">
      <div className="app-cube-turn" ref={turnRef}>
        <div className="app-cube-ring">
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
        </div>
        <div aria-hidden className="app-cube-face" data-face="bottom" />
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
      </div>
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
  );
};
