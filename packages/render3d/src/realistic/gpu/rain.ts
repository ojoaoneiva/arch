/// <reference lib="dom" />
/**
 * Rain around the camera (M7.6): a few thousand thin streaks in a box that travels with the
 * camera, falling on the GPU. Each streak has a start height; its height now is that start
 * minus the time times the speed, wrapped inside the box (modulo), so the rain never runs out
 * and the CPU updates nothing per frame. The wind slants the streaks.
 */
import { BufferAttribute, BufferGeometry, LineSegments } from "three";
import { LineBasicNodeMaterial } from "three/webgpu";
import { attribute, float, mod, positionLocal, time, uniform, vec3 } from "three/tsl";
import { seededRandom } from "../grass-scatter.ts";
import { WIND } from "./wind.ts";

const STREAKS = 6000;
const SPAN = 40;
const HEIGHT = 24;
const LENGTH = 0.45;
const SPEED = 9;

const streaks = (): BufferGeometry => {
  const random = seededRandom(23);
  const positions = new Float32Array(STREAKS * 6);
  const bases = new Float32Array(STREAKS * 2);
  for (let i = 0; i < STREAKS; i++) {
    const [x, z, base] = [(random() - 0.5) * SPAN, (random() - 0.5) * SPAN, random() * HEIGHT];
    positions.set([x, 0, z, x, LENGTH, z], i * 6);
    bases.set([base, base], i * 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("base", new BufferAttribute(bases, 1));
  return geometry;
};

export interface Rain {
  readonly mesh: LineSegments;
  /** `amount` 0 to 1; the box is centred on `at` (scene metres). */
  readonly apply: (amount: number, at: readonly [number, number, number]) => void;
  readonly dispose: () => void;
}

export const rainOf = (): Rain => {
  const amount = uniform(0);
  const material = new LineBasicNodeMaterial({ color: 0xc9d3dc, transparent: true });
  const fall = mod(attribute("base", "float").sub(time.mul(SPEED)), float(HEIGHT)).sub(HEIGHT / 2);
  const slant = positionLocal.y.mul(WIND).mul(0.8);
  material.positionNode = vec3(
    positionLocal.x.add(slant),
    fall.add(positionLocal.y),
    positionLocal.z,
  );
  material.opacityNode = amount.mul(0.35);
  const mesh = new LineSegments(streaks(), material);
  mesh.frustumCulled = false;
  return {
    mesh,
    apply: (value, at) => {
      amount.value = value;
      mesh.visible = value > 0.01;
      mesh.position.set(...at);
    },
    dispose: () => {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
};
