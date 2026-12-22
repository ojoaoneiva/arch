/**
 * Owns the WebGL renderer of one canvas and draws at most once per frame. Without WebGL the
 * editor keeps working (the model is unaffected); the failure goes to the local log.
 */
import {
  createRenderer2d,
  DEFAULT_DRAWING_THEME,
  type Renderer2d,
  type Viewport,
} from "@grafita/render2d";
import { useEffect, useRef, type RefObject } from "react";
import type { EditorScene } from "../editor/editor-session.ts";

export const usePlanRenderer = (
  canvasRef: RefObject<HTMLCanvasElement | null>,
  scene: EditorScene,
  view: Viewport,
  onError: (message: string) => void,
): void => {
  const renderer = useRef<Renderer2d | undefined>(undefined);
  const reportError = useRef(onError);
  reportError.current = onError;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return undefined;
    try {
      // Transparent: the base images are drawn on a canvas underneath.
      renderer.current = createRenderer2d(canvas, DEFAULT_DRAWING_THEME, null);
    } catch (error) {
      reportError.current(error instanceof Error ? error.message : "webgl unavailable");
    }
    return () => {
      renderer.current?.dispose();
      renderer.current = undefined;
    };
  }, [canvasRef]);

  useEffect(() => {
    if (view.width === 0 || view.height === 0) return undefined;
    const frame = requestAnimationFrame(() => {
      renderer.current?.render(scene, view);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [scene, view]);
};
