/// <reference lib="dom" />
/**
 * Wind in the vegetation (M7.6), moved on the GPU: every vertex of a tree or a tuft of grass
 * is pushed sideways by a slow sway, stronger towards the top (the trunk's foot stays put), plus
 * a quick flutter for leaves. Each instance gets its own phase from its index, so a row of
 * trees does not move in step. One shared uniform holds the wind's strength (0 to 1); the
 * renderer's clock drives the motion, so nothing is updated on the CPU per frame.
 */
import type { Node } from "three/webgpu";
import { float, instanceIndex, positionLocal, sin, time, uniform, vec3 } from "three/tsl";

/** The wind's strength, 0 (calm) to 1 (strong), for every material that sways. */
export const WIND = uniform(0);

/**
 * The displaced position of a vertex of a shape `height` metres tall: up to `reach` metres at
 * its top under the strongest wind, plus a flutter for leaves.
 */
export const swaying = (height: number, reach: number, flutter = false): Node<"vec3"> => {
  // A cheap per-instance random number in 0..1 (the classic sine hash), turned into an angle.
  const phase = instanceIndex.toFloat().mul(12.9898).sin().mul(43758.5453).fract().mul(6.2832);
  const up = positionLocal.y.div(float(Math.max(height, 0.01))).clamp(0, 1.5);
  const bend = up.mul(up).mul(WIND).mul(reach);
  const sway = sin(time.mul(1.3).add(phase)).mul(bend);
  const gust = sin(time.mul(0.37).add(phase.mul(0.5)))
    .mul(0.5)
    .add(0.5);
  const leaf = flutter
    ? sin(time.mul(7).add(positionLocal.x.mul(5)).add(phase))
        .mul(WIND)
        .mul(0.025)
        .mul(up)
    : float(0);
  return positionLocal.add(vec3(sway.mul(gust.add(0.5)).add(leaf), 0, sway.mul(0.4).add(leaf)));
};
