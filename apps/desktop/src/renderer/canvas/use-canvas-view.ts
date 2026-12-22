/** The canvas viewport (interface state): follows the element size; pan and zoom change it. */
import { resize, type Viewport } from "@grafita/render2d";
import { vec2, type Vec2 } from "@grafita/core";
import { useEffect, useState, type Dispatch, type RefObject, type SetStateAction } from "react";

/** Opens around a 6 × 4 m room at 1 cm per pixel. */
export const INITIAL_VIEW: Viewport = {
  center: vec2(3000, 2000),
  mmPerPixel: 10,
  width: 0,
  height: 0,
};

export const screenPoint = (event: {
  readonly clientX: number;
  readonly clientY: number;
  readonly currentTarget: Element;
}): Vec2 => {
  const box = event.currentTarget.getBoundingClientRect();
  return vec2(event.clientX - box.left, event.clientY - box.top);
};

export const useCanvasView = (
  canvasRef: RefObject<HTMLCanvasElement | null>,
): readonly [Viewport, Dispatch<SetStateAction<Viewport>>] => {
  const [view, setView] = useState(INITIAL_VIEW);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry === undefined) return;
      const { width, height } = entry.contentRect;
      setView((current) => resize(current, Math.round(width), Math.round(height)));
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
    };
  }, [canvasRef]);
  return [view, setView];
};
