/**
 * The library's 3D preview (M8): the chosen material on a ball, or the model, turning under a
 * studio light (render3d's library preview, WebGPU). When it has drawn an entry the catalog
 * has no picture for, it hands back a snapshot, which the grid shows from then on. Without
 * WebGPU, or when the preview fails, the entry's picture stands in.
 */
import { createLibraryPreview, type LibraryPreview, type PreviewTarget } from "@grafita/render3d";
import { useEffect, useRef, useState, type JSX } from "react";

export interface LibraryPreviewCanvasProps {
  readonly target: PreviewTarget;
  /** The entry's picture, shown when there is no 3D preview. */
  readonly fallback: string | undefined;
  /** Called with a WebP data URL once the target is drawn, when it wants one. */
  readonly onSnapshot?: ((url: string) => void) | undefined;
}

const keyOf = (target: PreviewTarget): string =>
  target.kind === "model"
    ? `model:${target.model}#${String(target.variant)}`
    : `${target.kind}:${target.id}`;

const useStage = (canvas: React.RefObject<HTMLCanvasElement | null>, fail: () => void) => {
  const stage = useRef<LibraryPreview | undefined>(undefined);
  useEffect(() => {
    const element = canvas.current;
    if (element === null || !("gpu" in navigator)) {
      fail();
      return undefined;
    }
    const preview = createLibraryPreview(element);
    stage.current = preview;
    const observer = new ResizeObserver(([entry]) => {
      if (entry === undefined) return;
      const ratio = window.devicePixelRatio;
      preview.resize(entry.contentRect.width * ratio, entry.contentRect.height * ratio);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      preview.dispose();
      stage.current = undefined;
    };
  }, [canvas, fail]);
  return stage;
};

export const LibraryPreviewCanvas = ({
  target,
  fallback,
  onSnapshot,
}: LibraryPreviewCanvasProps): JSX.Element => {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [fail] = useState(() => () => {
    setFailed(true);
  });
  const stage = useStage(canvas, fail);
  const key = keyOf(target);
  const latest = useRef({ target, onSnapshot });
  latest.current = { target, onSnapshot };
  useEffect(() => {
    const preview = stage.current;
    if (preview === undefined) return undefined;
    let current = true;
    preview.show(latest.current.target).then(
      () => {
        if (current) latest.current.onSnapshot?.(preview.snapshot());
      },
      () => {
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [stage, key]);
  if (failed) return fallback === undefined ? <span /> : <img alt="" src={fallback} />;
  return <canvas aria-hidden="true" ref={canvas} />;
};
