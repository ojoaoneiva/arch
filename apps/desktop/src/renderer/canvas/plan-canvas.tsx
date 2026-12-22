/** The plan of the active level: WebGL drawing plus pointer input for the active tool. */
import type { JSX } from "react";
import { useRef } from "react";
import { useEditorValue } from "../app/use-editor-value.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { useCanvasPointer } from "./use-canvas-pointer.ts";
import { useCanvasView } from "./use-canvas-view.ts";
import { usePlanRenderer } from "./use-plan-renderer.ts";

export interface PlanCanvasProps {
  readonly session: EditorSession;
  readonly onRendererError: (message: string) => void;
}

export const PlanCanvas = ({ session, onRendererError }: PlanCanvasProps): JSX.Element => {
  const t = useTranslate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = useEditorValue(session, (state) => state.scene, session.state().scene);
  const [view, setView] = useCanvasView(canvasRef);
  usePlanRenderer(canvasRef, scene, view, onRendererError);
  const handlers = useCanvasPointer(session, view, setView);
  return (
    <canvas
      aria-label={t("workspace.plan")}
      role="img"
      className="app-plan-canvas"
      data-elements={scene.primitives.length}
      data-mm-per-pixel={view.mmPerPixel}
      data-selected={scene.selected.size}
      ref={canvasRef}
      {...handlers}
    />
  );
};
