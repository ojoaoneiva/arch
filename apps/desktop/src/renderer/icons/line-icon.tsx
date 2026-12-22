/** Small monochrome glyphs drawn in the text colour (tab close, fit view), as on the board. */
import type { JSX } from "react";

const PATHS = {
  close: "M6 6l12 12M18 6L6 18",
  fit: "M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5",
  caret: "M1 2.5l3 3 3-3",
} as const;

export interface LineIconProps {
  readonly name: keyof typeof PATHS;
  readonly size: number;
  readonly strokeWidth: number;
}

export const LineIcon = ({ name, size, strokeWidth }: LineIconProps): JSX.Element => (
  <svg
    aria-hidden="true"
    className="app-line-icon"
    fill="none"
    height={size}
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={strokeWidth}
    viewBox={name === "caret" ? "0 0 8 8" : "0 0 24 24"}
    width={size}
  >
    <path d={PATHS[name]} />
  </svg>
);
