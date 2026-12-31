/// <reference lib="dom" />
/**
 * The live realistic view (M7.3, ADR-060): the render's scene (physical sky, sun or moon and
 * lamps, weather, PBR materials, library plants, grass) drawn in real time, navigable like the
 * working view (orbit, walk, gliding presets) and with the same selection. It speaks the
 * working view's interface (Renderer3d), so the app swaps one for the other with the style.
 *
 * WebGPURenderer runs on WebGPU and falls back to WebGL 2 by itself; it starts asynchronously,
 * so calls made before it is ready are kept and applied when it is. When the GPU is lost or
 * missing, `onError` tells the app, which goes back to the working view.
 */
import { PCFShadowMap, WebGPURenderer } from "three/webgpu";
import type { ElementId } from "@grafita/core";
import { fillOverlay } from "../../scene/overlay-objects.ts";
import { liveHit, liveRay } from "./live-pick.ts";
import { environmentOf, type EnvironmentInput } from "../../environment/environment.ts";
import {
  boundsOf,
  fitDistance,
  presetDirection,
  sphereOf,
  type ViewPreset,
} from "../../scene/camera-math.ts";
import { pngBytes } from "../../webgl/pick.ts";
import { createNavigator, type NavigationState } from "../../webgl/navigator.ts";
import type { CameraPose, Renderer3d, View3dOptions } from "../../webgl/renderer3d.ts";
import { FOV } from "../../webgl/stage.ts";
import { integratedGpu, type GpuInfo, type Quality } from "../quality.ts";
import { liveCamera } from "./live-camera.ts";
import type { LiveLook } from "./live-content.ts";
import { drawLive, pixelRatioOf, wake } from "./live-loop.ts";
import type { TurnListener } from "../../scene/cube-turn.ts";
import type { LibraryPlacement, LightPlacement, Solid } from "@grafita/views";
import { clusterLights } from "../../realistic/gpu/artificial-lights.ts";
import {
  disposeLive,
  initialLive,
  rebuild,
  relamp,
  reloadModels,
  type Live,
} from "./live-state.ts";

export interface LiveScenery {
  readonly luminaires: readonly LightPlacement[];
  /** Multiplies every lamp; 1 when absent. */
  readonly lampPower?: number | undefined;
  /** The content library's models (M8) and the project's imported model files. */
  readonly models?: readonly LibraryPlacement[] | undefined;
  readonly imported?: ((assetId: string) => Uint8Array | undefined) | undefined;
}

export interface LiveRenderer extends Renderer3d {
  readonly scenery: (scenery: LiveScenery) => void;
  /** Hour, weather and wind, eased in; `exposure` in stops. */
  readonly environment: (input: EnvironmentInput, exposure: number) => void;
  readonly quality: (quality: Quality) => void;
}

export interface LiveEvents {
  readonly onTurn?: TurnListener | undefined;
  readonly onNavigation?: ((state: NavigationState) => void) | undefined;
  readonly onError?: ((message: string) => void) | undefined;
}

interface Backend {
  readonly isWebGPUBackend?: boolean;
  readonly device?: {
    readonly limits?: { readonly maxTextureDimension2D?: number };
    readonly adapterInfo?: { readonly vendor?: string; readonly description?: string };
  };
  readonly gl?: WebGL2RenderingContext;
}

/** The GL renderer's name, when the browser tells it (WEBGL_debug_renderer_info). */
const NO_MODELS: readonly LibraryPlacement[] = [];

const glName = (gl: WebGL2RenderingContext | undefined): string => {
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  if (gl === undefined || info === null || info === undefined) return "";
  return String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
};

const webgpuOf = (device: Backend["device"]): GpuInfo => {
  const info = device?.adapterInfo;
  return {
    webgpu: true,
    maxTextureSize: device?.limits?.maxTextureDimension2D ?? 8192,
    integrated: integratedGpu(info?.vendor ?? "", info?.description ?? ""),
  };
};

const webglOf = (gl: WebGL2RenderingContext | undefined): GpuInfo => ({
  webgpu: false,
  maxTextureSize: (gl?.getParameter(gl.MAX_TEXTURE_SIZE) as number | undefined) ?? 4096,
  integrated: integratedGpu("", glName(gl)),
});

const gpuOf = (renderer: WebGPURenderer): GpuInfo => {
  const backend = renderer.backend as Backend;
  return backend.isWebGPUBackend === true ? webgpuOf(backend.device) : webglOf(backend.gl);
};

const start = async (live: Live, canvas: HTMLCanvasElement, events: LiveEvents): Promise<void> => {
  const renderer = new WebGPURenderer({ canvas, antialias: true });
  await renderer.init();
  clusterLights(renderer);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.onDeviceLost = () => {
    events.onError?.("gpu device lost");
  };
  Object.assign(live, { renderer, gpu: gpuOf(renderer) });
  renderer.setPixelRatio(pixelRatioOf(live));
  renderer.setSize(canvas.clientWidth || 1, canvas.clientHeight || 1, false);
  rebuild(live, () => {
    wake(live, events.onTurn);
  });
};

const presetPose = (live: Live, preset: ViewPreset | undefined): CameraPose => {
  const sphere = sphereOf(live.content?.bounds ?? boundsOf(live.solids));
  const pose = live.cam.pose();
  const away = {
    x: pose.eye.x - pose.target.x,
    y: pose.eye.y - pose.target.y,
    z: pose.eye.z - pose.target.z,
  };
  const length = Math.hypot(away.x, away.y, away.z) || 1;
  const direction =
    preset === undefined
      ? { x: away.x / length, y: away.y / length, z: away.z / length }
      : presetDirection(preset, live.north);
  const distance = fitDistance(sphere, live.cam.camera.fov, live.cam.camera.aspect) * 1.05;
  const { center } = sphere;
  const eye = {
    x: center.x + direction.x * distance,
    y: center.y + direction.y * distance,
    z: center.z + direction.z * distance,
  };
  return { eye, target: center };
};

const photoOf = (live: Live, onTurn: TurnListener | undefined): Uint8Array => {
  const canvas = live.renderer?.domElement;
  if (canvas === undefined) return new Uint8Array();
  drawLive(live, onTurn);
  const copy = document.createElement("canvas");
  copy.width = canvas.width;
  copy.height = canvas.height;
  copy.getContext("2d")?.drawImage(canvas, 0, 0);
  return pngBytes(copy.toDataURL("image/png"));
};

export const createLiveRenderer = (
  canvas: HTMLCanvasElement,
  events: LiveEvents = {},
): LiveRenderer => {
  const live = initialLive(liveCamera(canvas));
  const draw = (): void => {
    wake(live, events.onTurn);
  };
  live.cam.controls.addEventListener("change", () => {
    Object.assign(live, { lastMove: performance.now() });
    draw();
  });
  const navigator = createNavigator(
    {
      canvas,
      pose: live.cam.pose,
      setPose: live.cam.setPose,
      orbit: (on) => {
        Object.assign(live.cam.controls, { enabled: on });
      },
      draw,
    },
    events.onNavigation,
  );
  start(live, canvas, events).catch((error: unknown) => {
    events.onError?.(error instanceof Error ? error.message : "webgpu unavailable");
  });
  return liveApi(live, { canvas, navigator, draw, events });
};

interface Wiring {
  readonly canvas: HTMLCanvasElement;
  readonly navigator: ReturnType<typeof createNavigator>;
  readonly draw: () => void;
  readonly events: LiveEvents;
}

type PointerApi = Pick<LiveRenderer, "hit" | "ray" | "overlay" | "hold">;

const pointerApi = (live: Live, canvas: HTMLCanvasElement, draw: () => void): PointerApi => ({
  hit: (x, y) => liveHit(live, canvas, x, y),
  ray: (x, y) => liveRay(live, canvas, x, y),
  overlay: (overlay) => {
    fillOverlay(live.overlay, overlay);
    draw();
  },
  hold: (on) => {
    Object.assign(live.cam.controls, { enableRotate: !on });
  },
});

const resizer =
  (live: Live, draw: () => void) =>
  (w: number, h: number): void => {
    const [width, height] = [Math.max(1, w), Math.max(1, h)];
    Object.assign(live.cam.camera, { aspect: width / height });
    live.cam.camera.updateProjectionMatrix();
    live.renderer?.setSize(width, height, false);
    draw();
  };

const walkApi = (
  live: Live,
  navigator: Wiring["navigator"],
): Pick<LiveRenderer, "navigate" | "walk"> => {
  let passable: ReadonlySet<ElementId> = new Set();
  return {
    navigate: (mode) => {
      navigator.setSolids(live.solids, passable);
      navigator.setMode(mode);
    },
    walk: (options, through) => {
      passable = through;
      navigator.setSolids(live.solids, passable);
      navigator.setWalk(options);
    },
  };
};

const liveApi = (live: Live, { canvas, navigator, draw, events }: Wiring): LiveRenderer => {
  const rebuilt = (): void => {
    rebuild(live, draw);
  };
  return {
    ...sceneApi(live, rebuilt, draw),
    resize: resizer(live, draw),
    showPreset: (preset) => {
      navigator.glide(presetPose(live, preset));
    },
    frame: () => {
      navigator.glide(presetPose(live, undefined));
    },
    ...pointerApi(live, canvas, draw),
    photo: () => photoOf(live, events.onTurn),
    camera: live.cam.pose,
    setCamera: (pose) => {
      Object.assign(live, { framed: true });
      live.cam.setPose(pose);
    },
    ...walkApi(live, navigator),
    dispose: () => {
      navigator.dispose();
      void live.renderer?.setAnimationLoop(null);
      disposeLive(live);
    },
  };
};

type SceneApi = Pick<
  LiveRenderer,
  "update" | "cut" | "select" | "scenery" | "environment" | "quality"
>;

/** Takes the solids and options in; whether the scene must be built again. */
const updated = (live: Live, solids: readonly Solid[], options: View3dOptions): boolean => {
  const look: LiveLook = options.style === "model-paper" ? "maquette" : "realistic";
  const changed = solids !== live.solids || look !== live.look;
  Object.assign(live, { north: options.north, solids, look });
  // Its projection is brought up to date with the depth range, before each frame.
  Object.assign(live.cam.camera, { fov: options.lens ?? FOV });
  return changed;
};

const sceneApi = (live: Live, rebuilt: () => void, draw: () => void): SceneApi => ({
  update: (solids, options) => {
    if (updated(live, solids, options)) rebuilt();
    else draw();
    if (live.framed || solids.length === 0) return;
    Object.assign(live, { framed: true });
    live.cam.setPose(presetPose(live, "iso"));
  },
  cut: (cut) => {
    if (JSON.stringify(cut) === JSON.stringify(live.cut)) return;
    const turned = (cut === undefined) !== (live.cut === undefined);
    Object.assign(live, { cut });
    // Cutting or not changes every shader; a plane that moves only its numbers.
    if (turned) rebuilt();
    else {
      live.clip.show(cut, live.solids);
      draw();
    }
  },
  select: (ids) => {
    Object.assign(live, { selected: ids });
    live.selection.show(live.solids, ids);
    draw();
  },
  scenery: ({ luminaires, lampPower, models, imported }) => {
    relamp(live, luminaires, lampPower ?? 1);
    reloadModels(live, models ?? NO_MODELS, imported ?? (() => undefined), draw);
    draw();
  },
  environment: (input, exposure) => {
    const to = environmentOf(input);
    // Before the first frame there is nothing to ease from.
    const blend =
      live.stage === undefined
        ? undefined
        : { from: live.environment, to, start: performance.now() };
    Object.assign(live, {
      exposure,
      blend,
      environment: blend === undefined ? to : live.environment,
    });
    draw();
  },
  quality: (quality) => {
    if (quality === live.quality) return;
    Object.assign(live, { quality });
    live.renderer?.setPixelRatio(pixelRatioOf(live));
    rebuilt();
  },
});
