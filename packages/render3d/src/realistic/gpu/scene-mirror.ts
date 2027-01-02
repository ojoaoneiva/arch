/// <reference lib="dom" />
/**
 * A flat mirror of the scene, for water (M11.13) and glass (M11.9): the scene drawn again from
 * the other side of a plane, into a picture the material reads.
 *
 * That picture has the same samples and colour space as the one three.js draws the view into.
 * With others, the GPU would compile every material again for the mirror, one by one, and the
 * view would freeze for seconds the first time a mirror comes into sight.
 */
import { LinearSRGBColorSpace } from "three/webgpu";
import { reflector } from "three/tsl";

const SAMPLES = 4;

/** `scale`: how sharp it is, 1 as the screen. */
export const sceneMirror = (scale: number): ReturnType<typeof reflector> => {
  const mirror = reflector({ resolutionScale: scale, bounces: false, samples: SAMPLES });
  const base = mirror.reflector;
  const targetOf = base.getRenderTarget.bind(base);
  Object.assign(base, {
    getRenderTarget: (camera: Parameters<typeof targetOf>[0]) => {
      const target = targetOf(camera);
      Object.assign(target.texture, { colorSpace: LinearSRGBColorSpace });
      return target;
    },
  });
  return mirror;
};
