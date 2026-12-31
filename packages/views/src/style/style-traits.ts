/**
 * What a drawing style changes in the drawing itself, beyond its colours (M10.24): how the cut
 * is joined, how plants are drawn, whether people show. Colours belong to the renderers.
 */
import type { ViewStyle } from "@grafita/core";

export interface StyleTraits {
  /** The cut pieces joined into one shape with one contour, the ground apart. */
  readonly joinedCut: boolean;
  /** Floor patterns of wet areas (M10.3). */
  readonly floorPatterns: boolean;
  /** Plants as symbols, as line drawings or as patches of tone (M10.26). */
  readonly plants: "symbol" | "lines" | "patches";
  readonly people: boolean;
  /** What a section sees far behind is drawn lighter. */
  readonly depthCue: boolean;
  /**
   * What a section or elevation sees behind its lines: flat faces, or an image from the 3D
   * engine with the same camera (the Brutalista's hatching and shadows, M10.23).
   */
  readonly tones: "faces" | "image";
}

const WORKING: StyleTraits = {
  joinedCut: false,
  floorPatterns: true,
  plants: "symbol",
  people: false,
  depthCue: false,
  tones: "faces",
};

const ILLUSTRATED: StyleTraits = {
  joinedCut: true,
  floorPatterns: true,
  plants: "patches",
  people: true,
  depthCue: false,
  tones: "faces",
};

const TRAITS: Readonly<Record<ViewStyle, StyleTraits>> = {
  technical: WORKING,
  executive: WORKING,
  humanized: WORKING,
  presentation: { ...ILLUSTRATED, plants: "lines", depthCue: true },
  soft: { ...ILLUSTRATED, floorPatterns: false },
  sage: { ...ILLUSTRATED, plants: "lines" },
  brutalist: { ...ILLUSTRATED, plants: "lines", depthCue: true, tones: "image" },
  garden: ILLUSTRATED,
  monochrome: { ...ILLUSTRATED, depthCue: true },
};

export const styleTraits = (style: ViewStyle): StyleTraits => TRAITS[style];
