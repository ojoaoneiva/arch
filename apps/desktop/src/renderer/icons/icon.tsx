/** SVG icon from path data. Decorative: the button around it carries the accessible label. */
import type { JSX } from "react";

export interface IconStroke {
  readonly d: string;
  /** Design token name for the stroke (doc 08: ink, copper, blue, ochre). */
  readonly tone?: "ink" | "copper" | "blue" | "ochre";
  readonly fill?: "none" | "light" | "light-blue" | "light-copper" | "white";
}

export interface IconProps {
  readonly strokes: readonly IconStroke[];
  readonly size?: number;
}

export const Icon = ({ strokes, size = 24 }: IconProps): JSX.Element => (
  <svg aria-hidden="true" className="app-icon" height={size} viewBox="0 0 24 24" width={size}>
    {strokes.map((stroke) => (
      <path
        d={stroke.d}
        data-fill={stroke.fill ?? "none"}
        data-tone={stroke.tone ?? "ink"}
        key={stroke.d}
      />
    ))}
  </svg>
);
