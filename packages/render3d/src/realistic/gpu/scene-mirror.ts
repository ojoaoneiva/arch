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
import type { MirrorTurns } from "../mirror-turns.ts";

const SAMPLES = 4;

/** How sharp a mirror is, 1 as the screen, and who tells when it is drawn. */
export interface MirrorUse {
  readonly scale: number;
  readonly turns: MirrorTurns;
}

/** A mirror being drawn asks for no other: what it shows has no mirrors. */
const drawing = { now: false };

export const sceneMirror = ({ scale, turns }: MirrorUse): ReturnType<typeof reflector> => {
  const mirror = reflector({ resolutionScale: scale, bounces: false, samples: SAMPLES });
  const base = mirror.reflector;
  const targetOf = base.getRenderTarget.bind(base);
  const draw = base.updateBefore.bind(base);
  Object.assign(base, {
    updateBefore: (frame: Parameters<typeof draw>[0]) => {
      if (drawing.now) return false;
      // It keeps the picture it has.
      if (!turns.ask(base)) return undefined;
      drawing.now = true;
      try {
        return draw(frame);
      } finally {
        drawing.now = false;
      }
    },
    getRenderTarget: (camera: Parameters<typeof targetOf>[0]) => {
      const target = targetOf(camera);
      Object.assign(target.texture, { colorSpace: LinearSRGBColorSpace });
      return target;
    },
  });
  return mirror;
};
