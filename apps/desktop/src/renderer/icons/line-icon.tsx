/**
 * Small monochrome glyphs drawn in the text colour (tab close, fit view, the navigator tree and
 * the 3D view controls), traced from the design boards.
 */
import type { JSX } from "react";

const PATHS = {
  close: "M6 6l12 12M18 6L6 18",
  fit: "M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5",
  caret: "M1 2.5l3 3 3-3",
  chevron: "M9 6l6 6-6 6",
  down: "M6 9l6 6 6-6",
  collapse: "M7 4l5 5 5-5 M7 20l5-5 5 5",
  unfold: "M12 4v16 M8 8l4-4 4 4 M8 16l4 4 4-4",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-4-4",
  filter: "M4 5h16l-6 7v6l-4 2v-8z",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  folderOpen: "M3 18V7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V10 M3 18l2.4-7.2h16.5L19 18.2z",
  plan: "M4 4h16v16H4z M4 11h8 M12 4v7 M12 15h8 M12 11v9",
  section: "M3 20h18 M6 20V5h12v15 M6 11h12 M9 5v6 M15 11v9",
  joinery: "M4 4h16v16H4z M12 4v16 M4 12h8",
  sheet: "M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5",
  comment: "M4 5h16v11H10l-4 4v-4H4z M8 9h8 M8 12h5",
  level: "M3 17h18 M6 12h12 M9 7h6",
  plus: "M12 5v14 M5 12h14",
  expand:
    "M4 4l5.5 5.5 M9.5 5v4.5H5 M20 4l-5.5 5.5 M14.5 5v4.5H19 M4 20l5.5-5.5 M5 14.5h4.5V19 M20 20l-5.5-5.5 M19 14.5h-4.5V19",
  maquette: "M4 19h16 M5.5 16h13 M7 13h10 M9 13V5h6v8 M9 9h6",
  projection: "M12 13V4 M10 6l2-2 2 2 M12 13l-7 5 M5 15.2V18h2.8 M12 13l7 5 M19 15.2V18h-2.8",
  camera:
    "M3.5 9a2 2 0 0 1 2-2h2l1.6-2.2h5.8L16.5 7h2a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z M12 9.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2.5v2 M12 19.5v2 M2.5 12h2 M19.5 12h2 M5.3 5.3l1.4 1.4 M17.3 17.3l1.4 1.4 M18.7 5.3l-1.4 1.4 M6.7 17.3l-1.4 1.4",
  check: "M5 12.5l4.5 4.5L19 7.5",
  cube: "M12 3l8 4.5v9L12 21l-8-4.5v-9z M12 12l8-4.5 M12 12v9 M12 12L4 7.5",
  more: "M6 12h.01 M12 12h.01 M18 12h.01",
  landscape: "M3 19l6-8 4 5 3-3 5 6z M16.5 4.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  render:
    "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z",
  walk: "M13.5 3.5a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z M9 21l2.2-6.2 2.8 2.7V21 M11.2 14.8l-.7-4.6 2.9-1.4 1.8 2.7 2.8 1 M10.5 10.2l-2.8 1.9-.9 3",
  cloud: "M7 18.5h10.2a3.8 3.8 0 0 0 .4-7.6 5.6 5.6 0 0 0-10.8 1.4A3.1 3.1 0 0 0 7 18.5z",
  eye: "M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z",
} as const;

export type LineIconName = keyof typeof PATHS;

export interface LineIconProps {
  readonly name: LineIconName;
  readonly size: number;
  /** 1.6 when absent. */
  readonly strokeWidth?: number;
}

export const LineIcon = ({ name, size, strokeWidth = 1.6 }: LineIconProps): JSX.Element => (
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
