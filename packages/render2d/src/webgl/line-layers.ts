/// <reference lib="dom" />
/**
 * The layers of the plan: the ground (the rooms' fill and their floor pattern), the fills, the
 * drawing's lines and the tool preview. The ground lies under the other fills, so furniture
 * filled white hides the floor under it, as on the reference board (M5C.12). Each is uploaded to the
 * GPU again only when its inputs change, so moving the cursor re-sends a few preview segments,
 * not the whole drawing.
 */
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  type Scene,
} from "three";
import type { ElementId, Vec2 } from "@grafita/core";
import type { DrawingPrimitive } from "@grafita/views";
import { toLineBuffers, type BufferInput } from "../buffers/line-buffers.ts";
import { linearColors } from "../buffers/linear-color.ts";
import { isGround, toFillBuffers } from "../buffers/fill-buffers.ts";
import { toStrokeBuffers } from "../buffers/stroke-buffers.ts";
import type { Inks } from "../theme/drawing-style.ts";

export interface DrawingScene {
  readonly primitives: readonly DrawingPrimitive[];
  readonly selected: ReadonlySet<ElementId>;
  readonly preview: readonly DrawingPrimitive[];
  /** The style and scale of the view, or of each view on a sheet (M10.24). */
  readonly inks: Inks;
}

export interface LineLayers {
  readonly update: (drawing: DrawingScene, origin: Vec2) => void;
  readonly dispose: () => void;
}

const setBuffers = (
  geometry: BufferGeometry,
  buffers: { readonly positions: Float32Array; readonly colors: Float32Array },
): void => {
  geometry.setAttribute("position", new BufferAttribute(buffers.positions, 3));
  geometry.setAttribute("color", new BufferAttribute(linearColors(buffers.colors), 3));
};

const upload = (geometry: BufferGeometry, input: BufferInput): void => {
  setBuffers(geometry, toLineBuffers(input));
};

interface Layer {
  readonly lines: BufferGeometry;
  readonly fills: BufferGeometry;
  readonly strokes?: BufferGeometry;
}

const uploadDrawing = (
  layer: Layer,
  primitives: readonly DrawingPrimitive[],
  { drawing, origin }: { drawing: DrawingScene; origin: Vec2 },
): void => {
  const { selected, inks } = drawing;
  upload(layer.lines, { primitives, selected, preview: [], origin, inks });
  setBuffers(layer.fills, toFillBuffers({ primitives, selected, origin, inks }));
  if (layer.strokes !== undefined)
    setBuffers(layer.strokes, toStrokeBuffers({ primitives, selected, origin, inks }));
};

const sameInks = (a: Inks, b: Inks): boolean =>
  a === b ||
  (a.base.style === b.base.style && a.base.unit === b.base.unit && a.bySource === b.bySource);

/** Whether the lines or fills of the drawing differ from the last upload. */
const drawingChanged = (drawing: DrawingScene, before: DrawingScene | undefined): boolean =>
  drawing.primitives !== before?.primitives ||
  drawing.selected !== before.selected ||
  !sameInks(drawing.inks, before.inks);

interface PreviewLayers {
  readonly lines: BufferGeometry;
  readonly fills: BufferGeometry;
}

/** The tool preview: its lines and, under them, the body of what is drawn (M5B.10). */
const uploadPreview = (layers: PreviewLayers, drawing: DrawingScene, origin: Vec2): void => {
  const { selected, preview, inks } = drawing;
  upload(layers.lines, { primitives: [], selected, preview, origin, inks });
  setBuffers(layers.fills, toFillBuffers({ primitives: preview, selected, origin, inks }));
};

/** No depth test: the layers draw in their order, a painter's (ground, fills, lines). */
const flat = { vertexColors: true, depthTest: false, depthWrite: false } as const;

interface Geometries {
  readonly groundFills: BufferGeometry;
  readonly groundLines: BufferGeometry;
  readonly fills: BufferGeometry;
  /** The lines a style gives a width (M10.24). */
  readonly strokes: BufferGeometry;
  readonly lines: BufferGeometry;
  /** The body of what a tool is drawing (a wall from its first click, M5B.10), over the drawing. */
  readonly previewFills: BufferGeometry;
  readonly previewLines: BufferGeometry;
}

/**
 * The layers' objects, bottom first. The buffers are replaced on every change, but three.js
 * keeps the bounding sphere it computed the first time: frustum culling would then hide the
 * drawing once the camera moves away from it (opening a sheet, framing a view). A 2D plan is
 * cheap to draw whole, so culling is off.
 */
const addObjects = (
  scene: Scene,
  g: Geometries,
  materials: { readonly line: LineBasicMaterial; readonly fill: MeshBasicMaterial },
): void => {
  const objects = [
    new Mesh(g.groundFills, materials.fill),
    new LineSegments(g.groundLines, materials.line),
    new Mesh(g.fills, materials.fill),
    new Mesh(g.strokes, materials.fill),
    new LineSegments(g.lines, materials.line),
    new Mesh(g.previewFills, materials.fill),
    new LineSegments(g.previewLines, materials.line),
  ];
  for (const [i, object] of objects.entries()) {
    object.frustumCulled = false;
    object.renderOrder = i;
  }
  scene.add(...objects);
};

export const createLineLayers = (scene: Scene): LineLayers => {
  const material = new LineBasicMaterial(flat);
  // Both faces: a stroke's quad may turn either way.
  const fillMaterial = new MeshBasicMaterial({ ...flat, side: DoubleSide });
  const g: Geometries = {
    groundFills: new BufferGeometry(),
    groundLines: new BufferGeometry(),
    fills: new BufferGeometry(),
    strokes: new BufferGeometry(),
    lines: new BufferGeometry(),
    previewFills: new BufferGeometry(),
    previewLines: new BufferGeometry(),
  };
  addObjects(scene, g, { line: material, fill: fillMaterial });
  let last: { readonly drawing: DrawingScene; readonly origin: Vec2 } | undefined;
  return {
    update: (drawing, origin) => {
      const moved = origin !== last?.origin;
      const before = last?.drawing;
      if (moved || drawingChanged(drawing, before)) {
        const scene = { drawing, origin };
        const ground = drawing.primitives.filter(isGround);
        const rest = drawing.primitives.filter((p) => !isGround(p));
        uploadDrawing({ lines: g.groundLines, fills: g.groundFills }, ground, scene);
        uploadDrawing({ lines: g.lines, fills: g.fills, strokes: g.strokes }, rest, scene);
      }
      if (moved || drawing.preview !== before?.preview) {
        uploadPreview({ lines: g.previewLines, fills: g.previewFills }, drawing, origin);
      }
      last = { drawing, origin };
    },
    dispose: () => {
      for (const geometry of Object.values(g) as BufferGeometry[]) geometry.dispose();
      material.dispose();
      fillMaterial.dispose();
    },
  };
};
