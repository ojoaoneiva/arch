/// <reference lib="dom" />
/**
 * The layers of the plan: the fills, the drawing's lines and the tool preview. Each is uploaded to the
 * GPU again only when its inputs change, so moving the cursor re-sends a few preview segments,
 * not the whole drawing.
 */
import {
  BufferAttribute,
  BufferGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  type Scene,
} from "three";
import type { ElementId, Vec2 } from "@grafita/core";
import type { DrawingPrimitive } from "@grafita/views";
import { toLineBuffers, type BufferInput, type DrawingTheme } from "../buffers/line-buffers.ts";
import { DEFAULT_FILL_THEME, toFillBuffers } from "../buffers/fill-buffers.ts";

export interface DrawingScene {
  readonly primitives: readonly DrawingPrimitive[];
  readonly selected: ReadonlySet<ElementId>;
  readonly preview: readonly DrawingPrimitive[];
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
  geometry.setAttribute("color", new BufferAttribute(buffers.colors, 3));
};

const upload = (geometry: BufferGeometry, input: BufferInput): void => {
  setBuffers(geometry, toLineBuffers(input));
};

export const createLineLayers = (scene: Scene, theme: DrawingTheme): LineLayers => {
  const material = new LineBasicMaterial({ vertexColors: true });
  const drawingLayer = new BufferGeometry();
  const previewLayer = new BufferGeometry();
  const fillLayer = new BufferGeometry();
  const fillMaterial = new MeshBasicMaterial({ vertexColors: true });
  // The buffers are replaced on every change, but three.js keeps the bounding sphere it computed
  // the first time: frustum culling would then hide the drawing once the camera moves away from
  // it (opening a sheet, framing a view). A 2D plan is cheap to draw whole, so culling is off.
  const objects = [
    new Mesh(fillLayer, fillMaterial),
    new LineSegments(drawingLayer, material),
    new LineSegments(previewLayer, material),
  ];
  for (const object of objects) object.frustumCulled = false;
  scene.add(...objects);
  let last: { readonly drawing: DrawingScene; readonly origin: Vec2 } | undefined;
  return {
    update: (drawing, origin) => {
      const moved = origin !== last?.origin;
      const before = last?.drawing;
      if (
        moved ||
        drawing.primitives !== before?.primitives ||
        drawing.selected !== before.selected
      ) {
        upload(drawingLayer, { ...drawing, preview: [], origin, theme });
        const { primitives, selected } = drawing;
        const fills = DEFAULT_FILL_THEME;
        setBuffers(
          fillLayer,
          toFillBuffers({ primitives, selected, origin, fills, selection: theme.selected }),
        );
      }
      if (moved || drawing.preview !== before?.preview) {
        const { selected, preview } = drawing;
        upload(previewLayer, { primitives: [], selected, preview, origin, theme });
      }
      last = { drawing, origin };
    },
    dispose: () => {
      drawingLayer.dispose();
      previewLayer.dispose();
      fillLayer.dispose();
      material.dispose();
      fillMaterial.dispose();
    },
  };
};
