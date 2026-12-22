/** Draws the plan's texts on the overlay canvas, once per frame, sized to the device pixels. */
import { DEFAULT_DRAWING_THEME, drawTexts, type Viewport } from "@grafita/render2d";
import { useEffect, type RefObject } from "react";
import type { EditorScene } from "../editor/editor-session.ts";

export const useTextLayer = (
  canvasRef: RefObject<HTMLCanvasElement | null>,
  scene: EditorScene,
  view: Viewport,
): void => {
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas === null || context === null || context === undefined) return undefined;
    const frame = requestAnimationFrame(() => {
      const ratio = window.devicePixelRatio;
      canvas.width = Math.round(view.width * ratio);
      canvas.height = Math.round(view.height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawTexts(context, scene, view, DEFAULT_DRAWING_THEME);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [canvasRef, scene, view]);
};
