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
import type { ElementId, Vec2 } from "@grafita/core";
import type { DrawingPrimitive } from "@grafita/views";
import {
  DEFAULT_DRAWING_THEME,
  toLineBuffers,
  type DrawingTheme,
} from "../buffers/line-buffers.ts";
import { chooseOrigin } from "../buffers/origin.ts";
import type { Viewport } from "../viewport/viewport.ts";

export interface DrawingScene {
  readonly primitives: readonly DrawingPrimitive[];
  readonly selected: ReadonlySet<ElementId>;
  readonly preview: readonly DrawingPrimitive[];
}

export interface Renderer2d {
  /** Pass the same `scene` object while only the view changes: buffers are then reused. */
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
  let origin: Vec2 | undefined;
  let drawn: DrawingScene | undefined;

  const upload = (drawing: DrawingScene, at: Vec2): void => {
    const buffers = toLineBuffers({ ...drawing, origin: at, theme });
    geometry.setAttribute("position", new BufferAttribute(buffers.positions, 3));
    geometry.setAttribute("color", new BufferAttribute(buffers.colors, 3));
  };

  return {
    render: (drawing, view) => {
      const nextOrigin = chooseOrigin(origin, view.center);
      if (drawing !== drawn || nextOrigin !== origin) upload(drawing, nextOrigin);
      origin = nextOrigin;
      drawn = drawing;
      // Vertices are relative to `origin`, so the camera sits at center − origin.
      const halfWidth = (view.width / 2) * view.mmPerPixel;
      const halfHeight = (view.height / 2) * view.mmPerPixel;
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.position.set(view.center.x - nextOrigin.x, view.center.y - nextOrigin.y, 10);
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
