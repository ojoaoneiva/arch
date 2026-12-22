/**
 * Pointer handling on the plan: left button feeds the active tool, middle button pans,
 * the wheel zooms around the cursor. Screen pixels become plan millimetres here.
 */
import { panBy, screenToWorld, zoomAt, type Viewport } from "@grafita/render2d";
import type { Vec2 } from "@grafita/core";
import {
  useRef,
  type Dispatch,
  type PointerEvent,
  type SetStateAction,
  type WheelEvent,
} from "react";
import type { EditorSession } from "../editor/editor-session.ts";
import { screenPoint } from "./use-canvas-view.ts";

/** A click this close to a line (in pixels) picks it, whatever the zoom. */
export const PICK_PIXELS = 6;
const ZOOM_PER_WHEEL_UNIT = 1.0015;
const PRIMARY = 0;
const MIDDLE = 1;

export interface CanvasPointerHandlers {
  readonly onPointerDown: (event: PointerEvent<HTMLCanvasElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLCanvasElement>) => void;
  readonly onPointerUp: () => void;
  readonly onWheel: (event: WheelEvent<HTMLCanvasElement>) => void;
}

export const useCanvasPointer = (
  session: EditorSession,
  view: Viewport,
  setView: Dispatch<SetStateAction<Viewport>>,
): CanvasPointerHandlers => {
  const panFrom = useRef<Vec2 | undefined>(undefined);
  const tolerance = PICK_PIXELS * view.mmPerPixel;
  return {
    onPointerDown: (event) => {
      const screen = screenPoint(event);
      if (event.button === MIDDLE) {
        panFrom.current = screen;
        event.currentTarget.setPointerCapture(event.pointerId);
      } else if (event.button === PRIMARY) {
        session.pointerDown(screenToWorld(view, screen), tolerance, event.shiftKey);
      }
    },
    onPointerMove: (event) => {
      const screen = screenPoint(event);
      const from = panFrom.current;
      if (from === undefined) {
        session.pointerMove(screenToWorld(view, screen), tolerance);
        return;
      }
      panFrom.current = screen;
      setView((current) => panBy(current, screen.x - from.x, screen.y - from.y));
    },
    onPointerUp: () => {
      panFrom.current = undefined;
    },
    onWheel: (event) => {
      const screen = screenPoint(event);
      setView((current) => zoomAt(current, screen, ZOOM_PER_WHEEL_UNIT ** -event.deltaY));
    },
  };
};
