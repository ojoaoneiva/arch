/**
 * The 3D view of the model (M2.7): solids derived from the model, drawn by render3d. A click
 * selects the element under the cursor; the small cube of views jumps to standard views.
 * Without WebGL the editor keeps working and the failure goes to the local log.
 */
import { BIM_SOLIDS, createSolidRegistry, deriveSolids } from "@grafita/views";
import { createRenderer3d, type Renderer3d, type ViewPreset } from "@grafita/render3d";
import { useEffect, useMemo, useRef, type JSX } from "react";
import { useEditorValue } from "../app/use-editor-value.ts";
import { sunVector, type View3dSettings } from "../editor/bim/view3d-options.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";

const SOLIDS = createSolidRegistry(BIM_SOLIDS);
const PRESETS: readonly ViewPreset[] = ["top", "front", "right", "back", "left", "iso"];

export interface View3dCanvasProps {
  readonly session: EditorSession;
  readonly settings: View3dSettings;
  readonly onRendererError: (message: string) => void;
}

const useRenderer3d = (
  canvas: React.RefObject<HTMLCanvasElement | null>,
  onError: (message: string) => void,
): React.RefObject<Renderer3d | undefined> => {
  const renderer = useRef<Renderer3d | undefined>(undefined);
  const reportError = useRef(onError);
  reportError.current = onError;
  useEffect(() => {
    const element = canvas.current;
    if (element === null) return undefined;
    try {
      renderer.current = createRenderer3d(element);
    } catch (error) {
      reportError.current(error instanceof Error ? error.message : "webgl unavailable");
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry !== undefined)
        renderer.current?.resize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      renderer.current?.dispose();
      renderer.current = undefined;
    };
  }, [canvas]);
  return renderer;
};

export const View3dCanvas = ({
  session,
  settings,
  onRendererError,
}: View3dCanvasProps): JSX.Element => {
  const t = useTranslate();
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRenderer3d(canvas, onRendererError);
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const phases = useEditorValue(session, (s) => s.phases, undefined);
  const solids = useMemo(() => deriveSolids(model, SOLIDS, { phases }), [model, phases]);
  useEffect(() => {
    renderer.current?.update(solids, {
      style: settings.style,
      projection: settings.projection,
      sun: sunVector(model, settings),
      north: model.project.north ?? 0,
    });
  }, [renderer, solids, settings, model]);
  return (
    <div className="app-view3d">
      <canvas
        aria-label={t("view3d.label")}
        className="app-view3d-canvas"
        data-solids={solids.length}
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const id = renderer.current?.pick(event.clientX - box.left, event.clientY - box.top);
          session.select(id === undefined ? [] : [id]);
        }}
        ref={canvas}
        role="img"
      />
      <div aria-label={t("view3d.presets")} className="app-view-cube" role="group">
        {PRESETS.map((preset) => (
          <button
            className="app-pill-button app-pill-text"
            key={preset}
            onClick={() => {
              renderer.current?.showPreset(preset);
            }}
            type="button"
          >
            {t(`view3d.preset.${preset}`)}
          </button>
        ))}
      </div>
    </div>
  );
};
