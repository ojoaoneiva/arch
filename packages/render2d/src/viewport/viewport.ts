/**
 * The 2D viewport: which part of the plan (mm) is on screen (px).
 *
 * Geometry note: the screen has y pointing down and its origin at the top-left; the plan has
 * y pointing up. `center` is the plan point at the middle of the canvas and `mmPerPixel` is
 * the zoom (smaller = closer). Converting is a scale plus a flip of y around the center.
 */
import { vec2, type Vec2 } from "@grafita/core";

export interface Viewport {
  readonly center: Vec2;
  readonly mmPerPixel: number;
  readonly width: number;
  readonly height: number;
}

/** From 0.01 mm per pixel (detail) to 1 m per pixel (site). */
export const ZOOM_LIMITS = { min: 0.01, max: 1000 } as const;

const clampZoom = (mmPerPixel: number): number =>
  Math.min(ZOOM_LIMITS.max, Math.max(ZOOM_LIMITS.min, mmPerPixel));

export const screenToWorld = (view: Viewport, screen: Vec2): Vec2 =>
  vec2(
    view.center.x + (screen.x - view.width / 2) * view.mmPerPixel,
    view.center.y - (screen.y - view.height / 2) * view.mmPerPixel,
  );

export const worldToScreen = (view: Viewport, world: Vec2): Vec2 =>
  vec2(
    view.width / 2 + (world.x - view.center.x) / view.mmPerPixel,
    view.height / 2 - (world.y - view.center.y) / view.mmPerPixel,
  );

/** Zooms by `factor` (> 1 = closer) keeping the plan point under the cursor still. */
export const zoomAt = (view: Viewport, screen: Vec2, factor: number): Viewport => {
  const anchor = screenToWorld(view, screen);
  const mmPerPixel = clampZoom(view.mmPerPixel / factor);
  return {
    ...view,
    mmPerPixel,
    center: vec2(
      anchor.x - (screen.x - view.width / 2) * mmPerPixel,
      anchor.y + (screen.y - view.height / 2) * mmPerPixel,
    ),
  };
};

/** Drags the plan by a screen delta in pixels (the plan follows the cursor). */
export const panBy = (view: Viewport, dx: number, dy: number): Viewport => ({
  ...view,
  center: vec2(view.center.x - dx * view.mmPerPixel, view.center.y + dy * view.mmPerPixel),
});

export const resize = (view: Viewport, width: number, height: number): Viewport => ({
  ...view,
  width,
  height,
});
