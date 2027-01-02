/// <reference lib="dom" />
/**
 * Post-processing of the realistic scene (M5C.16), shared by the live view and the render. The
 * effects are TSL nodes (three.js 0.188):
 *
 * - a first pass writes depth and view-space normals; GTAO (ground-truth ambient occlusion)
 *   reads them and darkens corners, joints and the ground under furniture, where light from the
 *   sky reaches less;
 * - the scene pass takes that occlusion into its ambient light only (the sun keeps its own
 *   shadows);
 * - bloom adds a faint glow around what is brighter than white (the sun on glass, lit windows).
 */
import type { Camera, Scene } from "three";
import { RenderPipeline, type WebGPURenderer } from "three/webgpu";
import { builtinAOContext, mrt, normalView, pass, screenUV } from "three/tsl";
import { ao } from "three/addons/tsl/display/GTAONode.js";
import { bloom } from "three/addons/tsl/display/BloomNode.js";

export interface PostPipeline {
  readonly render: () => void;
  /** Compiles the scene for these passes, whose targets are not the screen's. */
  readonly compile: () => Promise<void>;
  readonly dispose: () => void;
}

export const postPipeline = (
  renderer: WebGPURenderer,
  scene: Scene,
  camera: Camera,
): PostPipeline => {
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
  return {
    render: () => {
      pipeline.render();
    },
    compile: async () => {
      await prePass.compileAsync(renderer);
      await scenePass.compileAsync(renderer);
    },
    dispose: () => {
      pipeline.dispose();
    },
  };
};
