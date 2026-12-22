/**
 * Icon path data from the approved design board ("Fundação do design v1.0", sections 8 and 9):
 * 2D coloured icons for drawing tools and line icons for Modify. The Clay 3D sprites for the
 * building tools are a bundled asset still to be exported (M0-B7 open point); until then they
 * use simple 2D glyphs in the same grid.
 */
import type { IconStroke } from "./icon.tsx";

const line = (d: string): readonly IconStroke[] => [{ d }];

export const ICONS = {
  // Building tools (temporary 2D glyphs).
  wall: [
    { d: "M3 8h18v8H3z", fill: "light" },
    { d: "M3 12h18", tone: "copper" },
  ],
  floor: [{ d: "M3 15l9-5 9 5-9 5z", fill: "light-copper" }],
  ceiling: [{ d: "M3 6h18 M6 6v4 M12 6v4 M18 6v4", tone: "blue" }],
  roof: [{ d: "M3 15l9-9 9 9", tone: "copper" }, { d: "M6 15v5h12v-5" }],
  stair: [{ d: "M4 20v-4h4v-4h4V8h4V4h4" }],
  structure: [{ d: "M6 4v16 M18 4v16 M6 8h12 M6 16h12", tone: "blue" }],
  door: [
    { d: "M6 20V4h9v16", fill: "light-copper" },
    { d: "M12 12h.01", tone: "copper" },
  ],
  window: [
    { d: "M4 6h16v12H4z", fill: "light-blue" },
    { d: "M12 6v12 M4 12h16", tone: "blue" },
  ],
  opening: [{ d: "M4 6h5v12H4z M15 6h5v12h-5z", fill: "light" }],
  room: [
    { d: "M4 4h16v16H4z", fill: "light-copper" },
    { d: "M9 12h6", tone: "copper" },
  ],
  level: [{ d: "M3 12h18", tone: "blue" }, { d: "M17 8l4 4-4 4" }],
  terrain: [{ d: "M3 18l5-6 4 3 4-6 5 9z", fill: "light" }],
  materials: [
    { d: "M5 5h6v6H5z", fill: "light-copper" },
    { d: "M13 13h6v6h-6z", fill: "light-blue" },
  ],
  import: [{ d: "M12 4v11 M8 11l4 4 4-4" }, { d: "M4 18h16", tone: "copper" }],
  furniture: [{ d: "M4 11h16v5H4z", fill: "light-copper" }, { d: "M6 16v3 M18 16v3" }],
  joinery: [{ d: "M5 4h14v16H5z", fill: "light-copper" }, { d: "M12 4v16 M9 12h.01 M15 12h.01" }],
  // Drawing tools (design board, section 8).
  line: [
    { d: "M4 19L19 5" },
    { d: "M4 19a1.6 1.6 0 1 0 .1 0z M19 5a1.6 1.6 0 1 0 .1 0z", tone: "copper", fill: "white" },
  ],
  shapes: [
    { d: "M4 6h10v10H4z", fill: "light" },
    { d: "M15 9a5 5 0 1 0 .1 0z", tone: "blue", fill: "light-blue" },
  ],
  dimension: [{ d: "M4 15h16 M4 11v8 M20 11v8", tone: "copper" }, { d: "M8 8h8" }],
  text: [{ d: "M5 6h14 M12 6v13 M9 19h6" }],
  hatch: [
    { d: "M4 4h16v16H4z", fill: "light-copper" },
    { d: "M4 12l8-8 M4 20L20 4 M12 20l8-8", tone: "copper" },
  ],
  section: [
    { d: "M5 4h14v16H5z", fill: "light" },
    { d: "M3 12h18 M3 9v6 M21 9v6", tone: "copper" },
  ],
  sheet: [
    { d: "M4 5h16v14H4z", fill: "white" },
    { d: "M14 14h6v5h-6z", tone: "ochre" },
    { d: "M7 8h6 M7 11h4" },
  ],
  schedules: [
    { d: "M4 5h16v14H4z", fill: "white" },
    { d: "M4 9h16 M10 5v14", tone: "blue" },
  ],
  // Line icons for Modify (design board, section 8).
  select: line("M5 3l14 8-6 1.5L10 19z"),
  move: line(
    "M12 3v18 M3 12h18 M12 3l-2.5 2.5 M12 3l2.5 2.5 M12 21l-2.5-2.5 M12 21l2.5-2.5 M3 12l2.5-2.5 M3 12l2.5 2.5 M21 12l-2.5-2.5 M21 12l-2.5 2.5",
  ),
  rotate: line("M20 12a8 8 0 1 1-2.5-5.8 M20 4v5h-5"),
  copy: line("M8 8h12v12H8z M4 16V4h12"),
  mirror: line("M12 3v18 M8 7L3 17h5z M16 7l5 10h-5z"),
  array: line("M3 9h5v6H3z M10 9h5v6h-5z M17 9h4v6h-4z"),
  measure: line("M3 17L17 3l4 4L7 21z M7 13l2 2 M10 10l2 2 M13 7l2 2"),
  snap: line("M12 4a8 8 0 1 0 .1 0z M12 9a3 3 0 1 0 .1 0z"),
  ortho: line("M5 19V5 M5 19h14"),
  search: line("M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-4-4"),
  close: line("M6 6l12 12 M18 6L6 18"),
  fit: line("M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5"),
  save: line("M5 4h11l3 3v13H5z M8 4v5h7V4 M8 20v-6h8v6"),
  undo: line("M9 7L4 12l5 5 M4 12h11a5 5 0 0 1 0 10"),
  redo: line("M15 7l5 5-5 5 M20 12H9a5 5 0 0 0 0 10"),
} satisfies Record<string, readonly IconStroke[]>;

export type IconName = keyof typeof ICONS;
