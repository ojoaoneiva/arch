/**
 * The plan of the active level: base images underneath, the WebGL drawing, a text overlay and
 * pointer input for the active tool.
 */
import type { JSX } from "react";
import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import { screenToWorld, type Viewport } from "@grafita/render2d";
import { useCanvasMenu } from "../app/conceal-containers.tsx";
import { useEditorValue } from "../app/use-editor-value.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { PICK_PIXELS, useCanvasPointer } from "./use-canvas-pointer.ts";
import { fitView, screenPoint, useCanvasView } from "./use-canvas-view.ts";
import { useImageLayer } from "./use-image-layer.ts";
import { usePlanRenderer } from "./use-plan-renderer.ts";
import { useTextLayer } from "./use-text-layer.ts";
import { VanishingHandle } from "./vanishing-handle.tsx";

export interface PlanCanvasProps {
  readonly session: EditorSession;
  readonly onRendererError: (message: string) => void;
  /** Counts the clicks on Enquadrar: each new value frames the whole drawing. */
  readonly fit?: number;
}

/** Frames the drawing: when a view or project opens, and when Enquadrar is clicked. */
const useFraming = (
  session: EditorSession,
  {
    view,
    setView,
    fit,
  }: {
    readonly view: Viewport;
    readonly setView: Dispatch<SetStateAction<Viewport>>;
    readonly fit: number;
  },
): void => {
  // Opening a view or sheet frames it whole (paper millimetres differ from plan millimetres).
  const target = useEditorValue(session, (state) => state.target, session.state().target);
  useEffect(() => {
    if (target.kind === "level") return;
    setView((current) => fitView(current, session.state().scene.primitives));
  }, [target, session, setView]);
  // A project that opens with a drawing (the model project, a saved file) frames it whole.
  const sized = view.width > 0;
  useEffect(() => {
    const { primitives } = session.state().scene;
    if (sized && primitives.length > 0) setView((current) => fitView(current, primitives));
  }, [session, sized, setView]);
  useEffect(() => {
    if (fit > 0) setView((current) => fitView(current, session.state().scene.primitives));
  }, [fit, session, setView]);
};

export const PlanCanvas = ({ session, onRendererError, fit = 0 }: PlanCanvasProps): JSX.Element => {
  const t = useTranslate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLCanvasElement>(null);
  const scene = useEditorValue(session, (state) => state.scene, session.state().scene);
  const [view, setView] = useCanvasView(canvasRef);
  usePlanRenderer(canvasRef, scene, view, onRendererError);
  useTextLayer(textRef, scene, view);
  const model = useEditorValue(session, (state) => state.model, session.document.model());
  useImageLayer(imageRef, {
    images: scene.images,
    papers: scene.papers,
    tones: scene.tones,
    assets: model.assets,
    view,
  });
  const handlers = useCanvasPointer(session, view, setView);
  const menu = useCanvasMenu({ session, pane: "plan" }, (event) => {
    session.pickUnder(screenToWorld(view, screenPoint(event)), PICK_PIXELS * view.mmPerPixel);
  });
  const cursor = useEditorValue(session, (state) => state.cursor, "default");
  useFraming(session, { view, setView, fit });
  return (
    <>
      <canvas aria-hidden="true" className="app-image-canvas" ref={imageRef} />
      <canvas
        aria-label={t("workspace.plan")}
        role="img"
        className="app-plan-canvas"
        data-elements={scene.primitives.length}
        data-mm-per-pixel={view.mmPerPixel}
        data-cursor={cursor}
        data-selected={scene.selected.size}
        ref={canvasRef}
        {...handlers}
        onContextMenu={menu.onContextMenu}
        onMouseDown={menu.onRightPress}
      />
      <canvas aria-hidden="true" className="app-text-canvas" ref={textRef} />
      {menu.menu}
      {scene.vanish === undefined ? null : (
        <VanishingHandle session={session} view={view} vanish={scene.vanish} />
      )}
    </>
  );
};
