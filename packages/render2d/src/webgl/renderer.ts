/// <reference lib="dom" />
/**
 * Three.js glue (ADR-039): an orthographic camera over the plan and one LineSegments object.
 * Holds no model data; it redraws whatever primitives it is given (rule 1, rule 3).
 */
import {
  BufferAttribute,
  BufferGeometry,
  LineBasicMaterial,
  LineSegments,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from "three";
import type { ElementId } from "@grafita/core";
import type { DrawingPrimitive } from "@grafita/views";
import {
  DEFAULT_DRAWING_THEME,
  toLineBuffers,
  type DrawingTheme,
} from "../buffers/line-buffers.ts";
import type { Viewport } from "../viewport/viewport.ts";

export interface DrawingScene {
  readonly primitives: readonly DrawingPrimitive[];
  readonly selected: ReadonlySet<ElementId>;
  readonly preview: readonly DrawingPrimitive[];
}

export interface Renderer2d {
  readonly render: (scene: DrawingScene, view: Viewport) => void;
  readonly dispose: () => void;
}

export const createRenderer2d = (
  canvas: HTMLCanvasElement,
  theme: DrawingTheme = DEFAULT_DRAWING_THEME,
  background = 0xfdfdfd,
): Renderer2d => {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setClearColor(background);
  const scene = new Scene();
  const camera = new OrthographicCamera();
  const geometry = new BufferGeometry();
  const material = new LineBasicMaterial({ vertexColors: true });
  scene.add(new LineSegments(geometry, material));

  return {
    render: (drawing, view) => {
      const buffers = toLineBuffers({ ...drawing, origin: view.center, theme });
      geometry.setAttribute("position", new BufferAttribute(buffers.positions, 3));
      geometry.setAttribute("color", new BufferAttribute(buffers.colors, 3));
      // The camera sits at the viewport center, matching the relative vertex coordinates.
      const halfWidth = (view.width / 2) * view.mmPerPixel;
      const halfHeight = (view.height / 2) * view.mmPerPixel;
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.position.set(0, 0, 10);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(globalThis.devicePixelRatio);
      renderer.setSize(view.width, view.height, false);
      renderer.render(scene, camera);
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
};
