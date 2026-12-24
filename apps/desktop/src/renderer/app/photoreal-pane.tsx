/**
 * The renders of the 3D pane (M5C.7, M5C.16): Render realista or fotorrealista starts a job, the card shows its
 * progress and Cancelar aborts it; the finished PNG goes where the photos go (saved by the
 * File menu's picture flow).
 */
import { useCallback, useRef, useState, type JSX } from "react";
import type { PhotorealJob, RenderLevel } from "../canvas/use-photoreal.ts";
import { PhotorealProgress, type PhotorealState } from "../layout/photoreal-progress.tsx";

export interface Photoreal {
  readonly job: PhotorealJob | undefined;
  readonly state: PhotorealState | undefined;
  readonly start: (level: RenderLevel) => void;
  readonly cancel: () => void;
  readonly close: () => void;
}

export const usePhotorealJob = (onPhoto: ((png: Uint8Array) => void) | undefined): Photoreal => {
  const [job, setJob] = useState<PhotorealJob | undefined>(undefined);
  const [state, setState] = useState<PhotorealState | undefined>(undefined);
  const controller = useRef<AbortController | undefined>(undefined);
  const count = useRef(0);
  const start = useCallback(
    (level: RenderLevel) => {
      controller.current?.abort();
      const abort = new AbortController();
      controller.current = abort;
      count.current += 1;
      setState({ kind: "running", done: 0 });
      setJob({
        id: count.current,
        level,
        signal: abort.signal,
        onProgress: (done) => {
          setState({ kind: "running", done });
        },
        onDone: (png) => {
          setState(undefined);
          if (png !== undefined) onPhoto?.(png);
        },
        onFail: (reason) => {
          setState({ kind: "failed", reason });
        },
      });
    },
    [onPhoto],
  );
  const cancel = useCallback(() => {
    controller.current?.abort();
    setState(undefined);
  }, []);
  const close = useCallback(() => {
    setState(undefined);
  }, []);
  return { job, state, start, cancel, close };
};

export const PhotorealCard = ({
  photoreal,
}: {
  readonly photoreal: Photoreal;
}): JSX.Element | null =>
  photoreal.state === undefined ? null : (
    <PhotorealProgress
      onCancel={photoreal.cancel}
      onClose={photoreal.close}
      state={photoreal.state}
    />
  );
