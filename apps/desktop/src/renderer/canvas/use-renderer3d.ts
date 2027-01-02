/**
 * Which 3D engine draws the view (M7.3, ADR-060): the working view (WebGL: technical styles, cut
 * caps, edges) or the live realistic view (WebGPU or WebGL 2: sky, weather, PBR, plants) for the
 * Realista style. A canvas holds one kind of context for life, so switching engines mounts a
 * new canvas (the caller keys it by engine); the camera carries over. When the live view cannot
 * start or loses its GPU, the view falls back to the working engine and the failure goes to the
 * local log.
 */
import {
  createLiveRenderer,
  createRenderer3d,
  type CameraPose,
  type Renderer3d,
} from "@grafita/render3d";
import { useEffect, useRef, useState } from "react";
import { cubeTransform } from "../layout/view-cube.tsx";
import type { WalkSettings } from "../layout/walk-panel.tsx";

export type Engine = "work" | "live";

export interface RendererEvents {
  readonly onError: (message: string) => void;
  readonly onWalkMode?: ((mode: WalkSettings["mode"]) => void) | undefined;
}

export interface RendererHandle {
  readonly renderer: React.RefObject<Renderer3d | undefined>;
  /** Goes up each time an engine is created, so effects hand it the scene again. */
  readonly version: number;
  /** The engine actually running (live falls back to work after a failure). */
  readonly engine: Engine;
  /** The live view is getting its scene ready. */
  readonly busy: boolean;
}

type Latest = React.RefObject<RendererEvents & { fail: () => void; busy: (on: boolean) => void }>;

const created = (
  engine: Engine,
  element: HTMLCanvasElement,
  cube: React.RefObject<HTMLDivElement | null>,
  latest: Latest,
): Renderer3d => {
  // CSSOM, not a style attribute: allowed by the CSP (no inline styles in markup).
  const onTurn = (matrix: readonly number[]): void => {
    cube.current?.style.setProperty("transform", cubeTransform(matrix));
  };
  const onNavigation = (navigation: { mode: WalkSettings["mode"] }): void => {
    latest.current.onWalkMode?.(navigation.mode);
  };
  if (engine === "work") return createRenderer3d(element, onTurn, onNavigation);
  return createLiveRenderer(element, {
    onTurn,
    onNavigation,
    onBusy: (on) => {
      latest.current.busy(on);
    },
    onError: (message) => {
      latest.current.onError(message);
      latest.current.fail();
    },
  });
};

export const useRenderer3d = (
  canvas: React.RefObject<HTMLCanvasElement | null>,
  cube: React.RefObject<HTMLDivElement | null>,
  events: RendererEvents,
  wanted: Engine,
): RendererHandle => {
  const renderer = useRef<Renderer3d | undefined>(undefined);
  const pose = useRef<CameraPose | undefined>(undefined);
  const [version, setVersion] = useState(0);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const fail = (): void => {
    setFailed(true);
  };
  const latest: Latest = useRef({ ...events, fail, busy: setBusy });
  latest.current = { ...events, fail, busy: setBusy };
  const engine: Engine = wanted === "live" && !failed ? "live" : "work";
  useEffect(() => {
    const element = canvas.current;
    if (element === null) return undefined;
    try {
      renderer.current = created(engine, element, cube, latest);
      if (pose.current !== undefined) renderer.current.setCamera(pose.current);
      setVersion((v) => v + 1);
    } catch (error) {
      latest.current.onError(error instanceof Error ? error.message : "webgl unavailable");
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry !== undefined)
        renderer.current?.resize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      pose.current = renderer.current?.camera();
      renderer.current?.dispose();
      renderer.current = undefined;
    };
  }, [canvas, cube, engine]);
  return { renderer, version, engine, busy: busy && engine === "live" };
};
