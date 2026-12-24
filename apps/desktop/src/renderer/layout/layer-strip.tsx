/**
 * Pictures of a wall's layers (board "Parede com camadas"): the strip over the list, each
 * layer a band as thick as its share of the wall, filled as its cut is drawn in plan, with the
 * core named; and the small swatch of one layer in its row. SVG, so no inline style (CSP).
 */
import type { JSX } from "react";
import type { WallLayer } from "@grafita/core";
import { useTranslate } from "../i18n/i18n-context.tsx";

const WIDTH = 240;
const HEIGHT = 40;

/** The SVG paint of a fill: solid dark, a pattern, or nothing. */
const paintOf = (fill: WallLayer["fill"]): string => {
  if (fill === "hatch") return "url(#app-layer-hatch)";
  if (fill === "dots") return "url(#app-layer-dots)";
  return fill === "none" ? "#ffffff" : "#494949";
};

const Patterns = (): JSX.Element => (
  <defs>
    <pattern height="6" id="app-layer-hatch" patternUnits="userSpaceOnUse" width="6">
      <rect fill="#ffffff" height="6" width="6" />
      <path d="M0 6L6 0" stroke="#494949" strokeWidth="0.8" />
    </pattern>
    <pattern height="4" id="app-layer-dots" patternUnits="userSpaceOnUse" width="4">
      <rect fill="#ffffff" height="4" width="4" />
      <circle cx="2" cy="2" fill="#494949" r="0.6" />
    </pattern>
  </defs>
);

export interface LayerStripProps {
  readonly layers: readonly WallLayer[];
  /** The core, named on its band; none in a thumbnail. */
  readonly core?: number;
  readonly className?: string;
}

/** The section of the wall, its left face on top. */
export const LayerStrip = ({
  layers,
  core,
  className = "app-layer-strip",
}: LayerStripProps): JSX.Element => {
  const t = useTranslate();
  const total = layers.reduce((sum, layer) => sum + layer.thickness, 0) || 1;
  let y = 0;
  const bands = layers.map((layer, i) => {
    const h = (layer.thickness / total) * HEIGHT;
    const band = { y, h, layer, i };
    y += h;
    return band;
  });
  const coreBand = core === undefined ? undefined : bands[core];
  return (
    <svg
      aria-hidden="true"
      className={className}
      preserveAspectRatio="none"
      viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`}
    >
      <Patterns />
      {bands.map((b) => (
        <rect
          fill={paintOf(b.layer.fill)}
          height={b.h}
          key={b.i}
          stroke="#494949"
          strokeWidth="0.5"
          width={WIDTH}
          x="0"
          y={b.y}
        />
      ))}
      {coreBand === undefined ? null : (
        <text
          className="app-layer-core-label"
          dominantBaseline="middle"
          textAnchor="middle"
          x={WIDTH / 2}
          y={coreBand.y + coreBand.h / 2}
        >
          {t("properties.layerRoles.core")}
        </text>
      )}
    </svg>
  );
};

/** sRGB of each material in a thumbnail (board "Seletor", state 5: brick, block, board). */
const MATERIAL_COLOR: Readonly<Record<WallLayer["material"], string>> = {
  masonry: "#c47a4e",
  concrete: "#9b9d9b",
  plaster: "#e9e4da",
  drywall: "#f1f1ee",
  insulation: "#e8d77a",
  wood: "#b98a5a",
  stone: "#a59f94",
  glass: "#bcd3e0",
  generic: "#c9ccca",
};

/** A type's thumbnail: its layers as upright bands, left face on the left, in material colours. */
export const LayerThumb = ({ layers }: { readonly layers: readonly WallLayer[] }): JSX.Element => {
  const total = layers.reduce((sum, layer) => sum + layer.thickness, 0) || 1;
  let x = 0;
  return (
    <svg
      aria-hidden="true"
      className="app-type-thumb"
      preserveAspectRatio="none"
      viewBox="0 0 28 28"
    >
      {layers.map((layer, i) => {
        const w = (layer.thickness / total) * 28;
        const band = (
          <rect
            fill={MATERIAL_COLOR[layer.material]}
            height="28"
            key={i}
            stroke="#6b7271"
            strokeWidth="0.4"
            width={w}
            x={x}
            y="0"
          />
        );
        x += w;
        return band;
      })}
    </svg>
  );
};

/** One layer's fill in its row. */
export const LayerSwatch = ({ fill }: { readonly fill: WallLayer["fill"] }): JSX.Element => (
  <svg aria-hidden="true" className="app-layer-swatch" viewBox="0 0 14 14">
    <Patterns />
    <rect
      fill={paintOf(fill)}
      height="13"
      rx="2"
      stroke="#9aa09f"
      strokeWidth="0.8"
      width="13"
      x="0.5"
      y="0.5"
    />
  </svg>
);
