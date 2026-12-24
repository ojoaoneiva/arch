/**
 * Pointer handling on the plan: left button feeds the active tool, middle button pans (a
 * double click of it frames the drawing, doc 08), the wheel zooms around the cursor. Screen
 * pixels become plan millimetres here.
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
import { fitView, screenPoint } from "./use-canvas-view.ts";

/** A click this close to a line (in pixels) picks it, whatever the zoom. */
export const PICK_PIXELS = 6;
const ZOOM_PER_WHEEL_UNIT = 1.0015;
const PRIMARY = 0;
const MIDDLE = 1;
/** Two middle clicks this close (ms) are a double click. */
export const DOUBLE_CLICK_MS = 350;

/** Whether a middle press at `now` completes a double click begun at `last`. */
export const isDoubleClick = (last: number | undefined, now: number): boolean =>
  last !== undefined && now - last <= DOUBLE_CLICK_MS;

export interface CanvasPointerHandlers {
  readonly onPointerDown: (event: PointerEvent<HTMLCanvasElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLCanvasElement>) => void;
  readonly onPointerUp: (event: PointerEvent<HTMLCanvasElement>) => void;
  readonly onWheel: (event: WheelEvent<HTMLCanvasElement>) => void;
}

export const useCanvasPointer = (
  session: EditorSession,
  view: Viewport,
  setView: Dispatch<SetStateAction<Viewport>>,
): CanvasPointerHandlers => {
  const panFrom = useRef<Vec2 | undefined>(undefined);
  const lastMiddle = useRef<number | undefined>(undefined);
  const middleDown = (event: PointerEvent<HTMLCanvasElement>, screen: Vec2): void => {
    // No autoscroll: the middle button belongs to the drawing.
    event.preventDefault();
    panFrom.current = screen;
    event.currentTarget.setPointerCapture(event.pointerId);
    const double = isDoubleClick(lastMiddle.current, event.timeStamp);
    lastMiddle.current = double ? undefined : event.timeStamp;
    if (double) setView((current) => fitView(current, session.state().scene.primitives));
  };
  const tolerance = PICK_PIXELS * view.mmPerPixel;
  return {
    onPointerDown: (event) => {
      const screen = screenPoint(event);
      if (event.button === MIDDLE) {
        middleDown(event, screen);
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
    onPointerUp: (event) => {
      const panning = panFrom.current !== undefined;
      panFrom.current = undefined;
      // A release after a drag ends what the press took (a grip, a room name, a window).
      if (!panning && event.button === PRIMARY)
        session.pointerUp(screenToWorld(view, screenPoint(event)), tolerance);
    },
    onWheel: (event) => {
      const screen = screenPoint(event);
      setView((current) => zoomAt(current, screen, ZOOM_PER_WHEEL_UNIT ** -event.deltaY));
    },
  };
};
