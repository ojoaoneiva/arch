/// <reference lib="dom" />
/**
 * Three.js glue (ADR-039): an orthographic camera over the plan and two line layers (drawing
 * and preview). Holds no model data; it redraws whatever primitives it is given (rule 1, 3).
 */
import { OrthographicCamera, Scene, WebGLRenderer } from "three";
import type { Vec2 } from "@grafita/core";
import { DEFAULT_DRAWING_THEME, type DrawingTheme } from "../buffers/line-buffers.ts";
import { chooseOrigin } from "../buffers/origin.ts";
import type { Viewport } from "../viewport/viewport.ts";
import { createLineLayers, type DrawingScene } from "./line-layers.ts";

export type { DrawingScene } from "./line-layers.ts";

export interface Renderer2d {
  /** Keep the same `primitives`/`selected`/`preview` objects while unchanged: buffers are reused. */
  readonly render: (scene: DrawingScene, view: Viewport) => void;
  readonly dispose: () => void;
}

/** The visible plan rectangle around the camera, in mm. */
const frustumOf = (
  view: Viewport,
): { readonly halfWidth: number; readonly halfHeight: number } => ({
  halfWidth: (view.width / 2) * view.mmPerPixel,
  halfHeight: (view.height / 2) * view.mmPerPixel,
});

/** `background` null leaves the canvas transparent, so base images under it show through. */
export const createRenderer2d = (
  canvas: HTMLCanvasElement,
  theme: DrawingTheme = DEFAULT_DRAWING_THEME,
  background: number | null = 0xfdfdfd,
): Renderer2d => {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: background === null });
  if (background === null) renderer.setClearColor(0x000000, 0);
  else renderer.setClearColor(background);
  const scene = new Scene();
  const camera = new OrthographicCamera();
  const layers = createLineLayers(scene, theme);
  let origin: Vec2 | undefined;

  return {
    render: (drawing, view) => {
      const nextOrigin = chooseOrigin(origin, view.center);
      layers.update(drawing, nextOrigin);
      origin = nextOrigin;
      const { halfWidth, halfHeight } = frustumOf(view);
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      // Vertices are relative to `origin`, so the camera sits at center − origin.
      camera.position.set(view.center.x - nextOrigin.x, view.center.y - nextOrigin.y, 10);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(globalThis.devicePixelRatio);
      renderer.setSize(view.width, view.height, false);
      renderer.render(scene, camera);
    },
    dispose: () => {
      layers.dispose();
      renderer.dispose();
    },
  };
};
