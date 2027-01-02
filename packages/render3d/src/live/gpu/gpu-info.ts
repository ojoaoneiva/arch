/// <reference lib="dom" />
/** What the machine's GPU is, for the automatic quality (M7.4). */
import type { WebGPURenderer } from "three/webgpu";
import { integratedGpu, type GpuInfo } from "../quality.ts";

interface Backend {
  readonly isWebGPUBackend?: boolean;
  readonly device?: {
    readonly limits?: { readonly maxTextureDimension2D?: number };
    readonly adapterInfo?: { readonly vendor?: string; readonly description?: string };
  };
  readonly gl?: WebGL2RenderingContext;
}

/** The GL renderer's name, when the browser tells it (WEBGL_debug_renderer_info). */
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

/** The GPU under a renderer that has started. */
export const gpuOf = (renderer: WebGPURenderer): GpuInfo => {
  const backend = renderer.backend as Backend;
  return backend.isWebGPUBackend === true ? webgpuOf(backend.device) : webglOf(backend.gl);
};
