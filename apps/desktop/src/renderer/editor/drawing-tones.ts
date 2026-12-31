/**
 * What the 3D engine paints under the lines of what is shown (M10.23), and where on the drawing:
 * on a view's own millimetres, or on the paper of a sheet. The screen and the PDF both start here.
 */
import type { Model, Vec2 } from "@grafita/core";
import {
  sectionDrawing,
  type SheetLayout,
  type SolidRegistry,
  type ToneView,
} from "@grafita/views";

export interface PlacedTones {
  readonly view: ToneView;
  readonly rect: ToneView["rect"];
}

export interface DrawingEye {
  readonly tones: readonly PlacedTones[];
  /** The vanishing point of an open perspective section, to be dragged on it. */
  readonly vanish: Vec2 | undefined;
}

export const NO_EYE: DrawingEye = { tones: [], vanish: undefined };

export const viewEye = (model: Model, id: string, solids: SolidRegistry): DrawingEye => {
  const view = [...model.views.values()].find((v) => v.id === id);
  if (view === undefined || (view.kind !== "section" && view.kind !== "elevation")) return NO_EYE;
  const { tones, vanish } = sectionDrawing(model, view, solids);
  return { tones: tones === undefined ? [] : [{ view: tones, rect: tones.rect }], vanish };
};

export const sheetTones = (
  model: Model,
  layout: SheetLayout,
  solids: SolidRegistry,
): readonly PlacedTones[] =>
  layout.viewports.flatMap(({ view: id, origin, scale }) =>
    viewEye(model, id, solids).tones.map(({ view, rect }) => ({
      view,
      rect: {
        x: origin.x + rect.x / scale,
        y: origin.y + rect.y / scale,
        w: rect.w / scale,
        h: rect.h / scale,
      },
    })),
  );
