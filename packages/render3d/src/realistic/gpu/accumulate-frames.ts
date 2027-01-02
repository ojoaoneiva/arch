/// <reference lib="dom" />
/**
 * The frame loop of the architectural render (M7.10): each frame shifts the camera by a
 * fraction of a pixel and the sun within its disc (render-presets.ts), is copied at the final
 * size and added to a running sum; the average is the picture. A WebGPU canvas is cleared once
 * shown, so each frame is copied in the same task as it is drawn.
 */
import type { PerspectiveCamera } from "three";
import type { Environment } from "../../environment/environment.ts";
import { frameSum, pixelJitter, sunSample } from "../render-presets.ts";

export interface FrameLoop {
  readonly canvas: HTMLCanvasElement;
  readonly camera: PerspectiveCamera;
  readonly environment: Environment;
  readonly apply: (env: Environment) => void;
  readonly draw: () => void;
  readonly width: number;
  readonly height: number;
  readonly frames: number;
  readonly onFrame: (done: number) => void;
  /** Read through a call: the signal changes while the loop awaits. */
  readonly cancelled: () => boolean;
}

const FAINT_SUN = 0.4;

const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });

const grab = (loop: FrameLoop, context: CanvasRenderingContext2D): Uint8ClampedArray => {
  loop.draw();
  context.drawImage(loop.canvas, 0, 0, loop.width, loop.height);
  return context.getImageData(0, 0, loop.width, loop.height).data;
};

const shifted = (loop: FrameLoop, i: number): void => {
  const { x, y } = pixelJitter(i);
  const [w, h] = [loop.canvas.width, loop.canvas.height];
  loop.camera.setViewOffset(w, h, x, y, w, h);
  const env = loop.environment;
  // By moonlight there is no penumbra to draw, nor a shadow to draw again.
  if (env.lightIntensity < FAINT_SUN) return;
  loop.apply({ ...env, lightDirection: sunSample(env.lightDirection, i, loop.frames) });
};

/** The averaged picture on a canvas of the final size; undefined when cancelled. */
export const accumulateFrames = async (loop: FrameLoop): Promise<HTMLCanvasElement | undefined> => {
  const out = document.createElement("canvas");
  out.width = loop.width;
  out.height = loop.height;
  const context = out.getContext("2d", { willReadFrequently: true });
  if (context === null) return undefined;
  context.imageSmoothingQuality = "high";
  const sum = frameSum(loop.width * loop.height * 4);
  for (let i = 0; i < loop.frames; i++) {
    shifted(loop, i);
    await nextFrame();
    if (loop.cancelled()) return undefined;
    sum.add(grab(loop, context));
    loop.onFrame((i + 1) / loop.frames);
  }
  loop.camera.clearViewOffset();
  loop.apply(loop.environment);
  const image = new ImageData(sum.average(), loop.width, loop.height);
  context.putImageData(image, 0, 0);
  return out;
};
