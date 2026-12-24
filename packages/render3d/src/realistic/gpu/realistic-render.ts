/// <reference lib="dom" />
/**
 * The realistic render (M5C.16, ADR-059): a picture in seconds, in the style of architectural
 * real-time renderers: physical sky and sun with soft shadows, procedural PBR materials, grown
 * trees and grass, ambient occlusion and a little bloom. It rasterises, so it does not wait for
 * samples to converge like the path tracer (path-trace.ts, kept as the "fotorrealista" level).
 *
 * WebGPURenderer runs on WebGPU and falls back to WebGL 2 by itself, so it works on machines the
 * path tracer cannot use. The post effects are TSL nodes (three.js 0.188):
 *
 * - a first pass writes depth and view-space normals; GTAO (ground-truth ambient occlusion)
 *   reads them and darkens corners, joints and the ground under furniture, where light from the
 *   sky reaches less;
 * - the scene pass takes that occlusion into its ambient light only (the sun keeps its own
 *   shadows);
 * - bloom adds a faint glow around what is brighter than white (the sun on glass).
 *
 * The picture is drawn at twice the size and scaled down (supersampling): every final pixel is
 * the average of four, which smooths edges, leaves and grass. Nothing leaves the machine.
 */
import { ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, type Scene, Vector3 } from "three";
import { RenderPipeline, WebGPURenderer } from "three/webgpu";
import { builtinAOContext, mrt, normalView, pass, screenUV } from "three/tsl";
import { ao } from "three/addons/tsl/display/GTAONode.js";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import type { Vec3 } from "@grafita/core";
import type { Solid } from "@grafita/views";
import { pngBytes } from "../../webgl/pick.ts";
import { FOV } from "../../webgl/stage.ts";
import type { CutPlane } from "../../scene/cut-plane.ts";
import { toScene } from "../realistic-geometry.ts";
import type { TreeRequest } from "../tree-placement.ts";
import { realisticContent } from "./realistic-content.ts";
import { realisticStage } from "./realistic-scene.ts";

export interface RealisticRequest {
  readonly solids: readonly Solid[];
  readonly trees: readonly TreeRequest[];
  readonly eye: Vec3;
  readonly target: Vec3;
  readonly sun: Vec3 | undefined;
  readonly plane?: CutPlane | undefined;
  readonly width: number;
  readonly height: number;
  /** 0 to 1, after each step. */
  readonly onProgress?: ((done: number) => void) | undefined;
  readonly signal: AbortSignal;
}

const SUPERSAMPLE = 2;

/** Read through a call: the signal changes while the render awaits. */
const cancelled = (signal: AbortSignal): boolean => signal.aborted;

const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });

const cameraOf = (request: RealisticRequest): PerspectiveCamera => {
  const camera = new PerspectiveCamera(FOV, request.width / request.height, 0.05, 6000);
  camera.position.set(...toScene(request.eye));
  camera.lookAt(new Vector3(...toScene(request.target)));
  camera.updateMatrixWorld();
  return camera;
};

const pipelineOf = (
  renderer: WebGPURenderer,
  content: { scene: Scene; camera: PerspectiveCamera },
): RenderPipeline => {
  const { scene, camera } = content;
  const prePass = pass(scene, camera);
  prePass.transparent = false;
  prePass.setMRT(mrt({ output: normalView }));
  const occlusion = ao(prePass.getTextureNode("depth"), prePass.getTextureNode(), camera);
  occlusion.radius.value = 0.6;
  occlusion.thickness.value = 0.5;
  occlusion.resolutionScale = 0.5;
  const scenePass = pass(scene, camera);
  scenePass.contextNode = builtinAOContext(occlusion.getTextureNode().sample(screenUV).r);
  const color = scenePass.getTextureNode("output");
  const pipeline = new RenderPipeline(renderer);
  // The typings of the TSL addons describe BloomNode as a plain object.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
  pipeline.outputNode = color.add(bloom(color, 0.05, 0.2, 1.4));
  return pipeline;
};

/** The frame, scaled down to the asked size in the same task as it is drawn (a WebGPU canvas
 * is cleared once shown). */
const captured = (draw: () => void, canvas: HTMLCanvasElement, r: RealisticRequest) => {
  draw();
  const copy = document.createElement("canvas");
  copy.width = r.width;
  copy.height = r.height;
  const context = copy.getContext("2d");
  if (context !== null) {
    context.imageSmoothingQuality = "high";
    context.drawImage(canvas, 0, 0, r.width, r.height);
  }
  return pngBytes(copy.toDataURL("image/png"));
};

const rendererOf = async (canvas: HTMLCanvasElement, r: RealisticRequest) => {
  const renderer = new WebGPURenderer({ canvas, antialias: false });
  await renderer.init();
  renderer.setPixelRatio(1);
  renderer.setSize(r.width * SUPERSAMPLE, r.height * SUPERSAMPLE, false);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.5;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  return renderer;
};

/** Renders the view; undefined when cancelled. */
export const renderRealistic = async (
  request: RealisticRequest,
): Promise<Uint8Array | undefined> => {
  const canvas = document.createElement("canvas");
  const renderer = await rendererOf(canvas, request);
  const disposers: (() => void)[] = [];
  try {
    request.onProgress?.(0.05);
    const content = await realisticContent(request);
    disposers.push(content.dispose);
    request.onProgress?.(0.6);
    if (cancelled(request.signal)) return undefined;
    const stage = realisticStage(renderer, content.root, content.bounds, {
      sun: request.sun,
      materials: content.materials,
    });
    disposers.push(stage.dispose);
    const camera = cameraOf(request);
    await renderer.compileAsync(stage.scene, camera);

    request.onProgress?.(0.85);
    const pipeline = pipelineOf(renderer, { scene: stage.scene, camera });
    disposers.push(() => {
      pipeline.dispose();
    });
    const draw = (): void => {
      pipeline.render();
    };
    // The first frames build the shadow map and the pipeline's targets.
    for (let frame = 0; frame < 3; frame += 1) {
      await nextFrame();
      if (cancelled(request.signal)) return undefined;
      draw();
    }
    await nextFrame();
    const png = captured(draw, canvas, request);
    request.onProgress?.(1);
    return png;
  } finally {
    await nextFrame();
    disposers.reverse().forEach((dispose) => {
      dispose();
    });
    void Promise.resolve(renderer.dispose());
  }
};
