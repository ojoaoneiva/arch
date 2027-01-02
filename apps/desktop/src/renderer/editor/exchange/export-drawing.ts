/**
 * The drawn plan as DXF shapes (M1.6): what the plan shows, so dimensions and hatches leave as
 * lines and texts. Interface-only primitives (previews, guides, image outlines) are left out. Each shape keeps
 * the layer of the element it was drawn from (a block's parts take the insert's layer).
 */
import type { Model } from "@grafita/core";
import type { DxfItem, DxfShape } from "@grafita/interop";
import type { DrawingPrimitive, FillTone, LineStyle } from "@grafita/views";

const FULL_TURN = 2 * Math.PI - 1e-9;

/** Grey of each fill tone on paper: cut walls dark, finishes and objects light. */
export const FILL_SHADE: Readonly<Record<FillTone, number>> = {
  cut: 0.35,
  "cut-light": 0.7,
  room: 0.97,
  surface: 0.93,
  water: 0.9,
  object: 0.95,
  paper: 1,
  electrical: 0.4,
  note: 0.4,
  ceiling: 0.92,
  facade: 1,
  glass: 0.93,
  frame: 0.55,
  ink: 0.1,
  ground: 0.35,
  fixture: 0.95,
  built: 0.97,
  below: 0.97,
  plant: 0.9,
  person: 0.95,
};
export const INTERFACE_ONLY: ReadonlySet<LineStyle> = new Set([
  "preview",
  "guide",
  "frame",
  "axis",
  "covered",
]);

export const shapeOf = (p: DrawingPrimitive): DxfShape => {
  switch (p.kind) {
    case "line":
      return { kind: "line", a: p.a, b: p.b };
    case "arc":
      return p.sweep >= FULL_TURN
        ? { kind: "circle", center: p.center, radius: p.radius }
        : {
            kind: "arc",
            center: p.center,
            radius: p.radius,
            startAngle: p.startAngle,
            sweep: p.sweep,
          };
    case "text":
      return {
        kind: "text",
        position: p.position,
        text: p.text,
        height: p.height,
        rotation: p.rotation,
        align: p.align,
      };
    case "fill":
      return {
        kind: "fill",
        points: p.ring,
        shade: FILL_SHADE[p.tone],
        ...(p.holes === undefined ? {} : { holes: p.holes }),
      };
  }
};

export const dxfItems = (model: Model, primitives: readonly DrawingPrimitive[]): DxfItem[] =>
  primitives
    .filter((p) => !INTERFACE_ONLY.has(p.style))
    .map((p) => {
      const layerId = model.elements.get(p.source)?.layerId;
      const layer = layerId === undefined ? undefined : model.layers.get(layerId)?.name;
      return { shape: shapeOf(p), layer };
    });
