/** The Monocromático drawing style (M10.28): every colour from the ink's tones (views). */
import type { MonochromeInk } from "@grafita/core";
import { mix, monochromeTones } from "@grafita/views";
import type { Rgb } from "../buffers/line-buffers.ts";
import { DEFAULT_DRAWING_THEME } from "./theme-colors.ts";
import type { DrawingStyle, PlantPalette } from "./drawing-style.ts";

const WHITE: Rgb = [1, 1, 1];

/** Whether the ink could be taken for the selection's colour. */
const likeSelection = (line: Rgb): boolean => {
  const [r, g, b] = line;
  return b > r && b >= g && b - r > 0.15;
};

export const monochromeStyle = (ink: MonochromeInk): DrawingStyle => {
  const { base, line, floor, lit, shade } = monochromeTones(ink);
  const soft = (share: number): Rgb => mix(WHITE, line, share);
  const steps = [shade, lit, floor, mix(WHITE, floor, 0.5)] as const;
  const plants: PlantPalette = { cool: steps, olive: steps, bark: steps, flower: steps };
  return {
    background: WHITE,
    lines: {
      ...DEFAULT_DRAWING_THEME,
      line,
      demolished: soft(0.5),
      beyond: soft(0.75),
      note: line,
      electrical: line,
      opening: line,
      object: line,
      floor: soft(0.3),
      swing: soft(0.45),
      distant: soft(0.45),
      below: soft(0.3),
      plant: soft(0.7),
      person: line,
    },
    fills: {
      cut: line,
      "cut-light": lit,
      room: WHITE,
      surface: floor,
      object: WHITE,
      paper: WHITE,
      electrical: line,
      note: line,
      ceiling: floor,
      facade: floor,
      glass: lit,
      frame: WHITE,
      ink: line,
      ground: base,
      fixture: WHITE,
      built: WHITE,
      below: WHITE,
      plant: lit,
      person: WHITE,
      water: WHITE,
    },
    plants,
    widths: { outline: 0.25, ground: 0.5 },
    ...(likeSelection(line) ? { halo: true as const } : {}),
  };
};
