/// <reference lib="dom" />
/**
 * Water (M11.13, ADR-082). The pool keeps one flat face; what moves is its normal, from two
 * layers of the same ripples (water-pixels.ts) sliding across each other. At every point:
 *
 * - part of the light is mirrored, little looking straight down and nearly all at a grazing
 *   angle (Fresnel). The mirror is the scene drawn again from below the water, when the quality
 *   allows it; otherwise the sky alone;
 * - the rest goes in, bends, and shows the bottom: what was already drawn behind, shifted by the
 *   ripples. The longer its way through the water, the more it takes the water's colour (each
 *   metre takes the same fraction), down to the distance one can see;
 * - the web of light brightens what the bottom already shows, so at night only lamps make it.
 *
 * One clock moves all the water; a render leaves it still.
 */
import {
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshPhysicalNodeMaterial,
  type Node,
  type Object3D,
  RepeatWrapping,
} from "three/webgpu";
import {
  cameraPosition,
  cameraViewMatrix,
  positionWorld,
  screenUV,
  texture,
  uniform,
  vec2,
  vec3,
  vec4,
  viewportTexture,
} from "three/tsl";
import { sceneMirror } from "./scene-mirror.ts";
import type { SolidWater } from "@grafita/views";
import { METRES_PER_MM } from "../realistic-geometry.ts";
import { WATER_SIZE, waterPixels, WAVES_ACROSS } from "../water-pixels.ts";

/** Seconds the water has been moving. */
export const WATER_TIME = uniform(8);

const STEEPEST = 0.16;
/** Light lost to a third, three times over, is as far as one sees. */
const EXTINCTION = 3;
const WATER_INDEX_2 = 1.33 ** 2;

let ripples: DataTexture | undefined;
const rippleTexture = (): DataTexture => {
  if (ripples !== undefined) return ripples;
  const made = new DataTexture(waterPixels(), WATER_SIZE, WATER_SIZE);
  Object.assign(made, {
    wrapS: RepeatWrapping,
    wrapT: RepeatWrapping,
    magFilter: LinearFilter,
    minFilter: LinearMipmapLinearFilter,
    generateMipmaps: true,
    anisotropy: 8,
    needsUpdate: true,
  });
  ripples = made;
  return made;
};

/** The two layers of ripples: where each is read, in the image. */
const layersOf = ({ waveSize, speed }: SolidWater) => {
  const scale = 1 / (waveSize * METRES_PER_MM * WAVES_ACROSS);
  const at = positionWorld.xz.mul(scale);
  const turned = vec2(at.x.mul(0.8).sub(at.y.mul(0.6)), at.x.mul(0.6).add(at.y.mul(0.8)));
  const moved = WATER_TIME.mul(speed * 0.03);
  return [
    at.add(moved.mul(vec2(1, 0.4))),
    turned.mul(0.61).sub(moved.mul(vec2(0.3, 0.8))),
  ] as const;
};

const slopeOf = (water: SolidWater): Node<"vec2"> => {
  const [first, second] = layersOf(water).map((uv) =>
    texture(rippleTexture(), uv).xy.mul(2).sub(1),
  ) as [Node<"vec2">, Node<"vec2">];
  return first.add(second.mul(0.8)).mul(water.turbulence * STEEPEST);
};

/** Two webs of light crossing: bright only where both are. */
const webOf = (water: SolidWater): Node<"float"> => {
  const [first, second] = layersOf(water).map((uv) => texture(rippleTexture(), uv.mul(1.3)).z) as [
    Node<"float">,
    Node<"float">,
  ];
  return first.mul(second).mul(3 * water.caustics);
};

const inView = (direction: Node<"vec3">): Node<"vec3"> =>
  cameraViewMatrix.mul(vec4(direction, 0)).xyz.normalize();

/** The scene seen from below the water, and the object that tells where the water is. */
const mirrorOf = (slope: Node<"vec2">, height: number, resolutionScale: number) => {
  const mirror = sceneMirror(resolutionScale);
  mirror.target.rotateX(-Math.PI / 2);
  mirror.target.position.y = height;
  mirror.uvNode = mirror.uvNode?.add(slope.mul(0.35)) ?? null;
  return { node: mirror, target: mirror.target };
};

export interface WaterMaterial {
  readonly material: MeshPhysicalNodeMaterial;
  /** To be added to the scene with the water, when it mirrors. */
  readonly target: Object3D | undefined;
}

export interface WaterRequest {
  readonly water: SolidWater;
  /** The surface's height in the scene, in metres. */
  readonly height: number;
  /** How sharp its mirror is (1 as the screen); 0 mirrors only the sky. */
  readonly mirror: number;
}

export const waterMaterial = ({ water, height, mirror }: WaterRequest): WaterMaterial => {
  const slope = slopeOf(water);
  const normal = vec3(slope.x.negate(), 1, slope.y.negate()).normalize();
  const eye = cameraPosition.sub(positionWorld);
  const away = eye.length();
  const facing = eye.div(away).dot(normal).clamp(0, 1);
  const mirrored = facing.oneMinus().pow(5).mul(0.98).add(0.02);
  const bent = facing.mul(facing).oneMinus().div(WATER_INDEX_2).oneMinus().sqrt();
  const way = bent.reciprocal().mul(water.depth * METRES_PER_MM);
  const through = way.mul(-EXTINCTION / (water.clarity * METRES_PER_MM)).exp();
  const own = new Color(water.color);
  const strongest = Math.max(own.r, own.g, own.b, 1e-3);
  const tint = vec3(own.r / strongest, own.g / strongest, own.b / strongest);
  const shift = slope.mul(0.6).div(away.max(1));
  const bottom = viewportTexture(screenUV.add(shift)).rgb;
  const seen = bottom.mul(tint.pow(through.oneMinus())).mul(webOf(water).add(1));
  const inside = seen.mul(through).mul(mirrored.oneMinus());
  const glass = mirror > 0 ? mirrorOf(slope, height, mirror) : undefined;
  const material = new MeshPhysicalNodeMaterial({ roughness: 0.06, metalness: 0 });
  Object.assign(material, {
    transparent: true,
    colorNode: vec3(own.r, own.g, own.b).mul(through.oneMinus()).mul(mirrored.oneMinus()),
    normalNode: inView(normal),
    emissiveNode:
      glass === undefined ? inside : inside.add(glass.node.rgb.mul(mirrored).mul(water.reflection)),
    // With a mirror the sky is already in it.
    specularIntensity: glass === undefined ? water.reflection : 0,
  });
  return { material, target: glass?.target };
};
