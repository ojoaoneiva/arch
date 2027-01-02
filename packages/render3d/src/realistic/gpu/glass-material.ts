/// <reference lib="dom" />
/**
 * Window glass (M11.9, ADR-081). Clear glass has no colour of its own: it lets nearly all the
 * light through and mirrors the rest on its two faces, about 8 % seen from the front and nearly
 * all at a grazing angle (Fresnel). So the picture is what is behind, less what is mirrored,
 * plus the mirror: the scene drawn again from the other side of the pane for the largest glazed
 * planes, as the quality allows, and the sky's environment for the others.
 */
import {
  CustomBlending,
  DoubleSide,
  MeshPhysicalNodeMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Vector3,
} from "three/webgpu";
import { cameraPosition, normalWorldGeometry, positionWorld, uniform, vec3 } from "three/tsl";
import type { Object3D, UniformNode } from "three/webgpu";
import { sceneMirror } from "./scene-mirror.ts";
import type { GlassPlane } from "../glass-planes.ts";

/** How much a lit room shows in the panes at night, where no lamp is modelled (0 to 1). */
export type WindowGlow = UniformNode<"float", number>;
export const windowGlow = (): WindowGlow => uniform(0);
const GLOW = vec3(1, 0.54, 0.19).mul(0.5);

/** The light a pane takes on its way through. */
const TINT = 0.06;

export interface GlassMaterial {
  readonly material: MeshPhysicalNodeMaterial;
  readonly target: Object3D | undefined;
  /** Turns the mirror to the side the camera is on. */
  readonly face: (eye: Vector3) => void;
}

const mirrorOf = ({ normal, point }: GlassPlane, resolutionScale: number) => {
  const mirror = sceneMirror(resolutionScale);
  const at = new Vector3(...point);
  const across = new Vector3(...normal);
  const { target } = mirror;
  target.position.copy(at);
  return {
    node: mirror,
    target,
    face: (eye: Vector3): void => {
      const side = eye.clone().sub(at).dot(across) < 0 ? -1 : 1;
      target.quaternion.setFromUnitVectors(
        new Vector3(0, 0, 1),
        across.clone().multiplyScalar(side),
      );
      target.updateMatrixWorld();
    },
  };
};

/** `mirror`: how sharp the mirror of the plane is (1 as the screen); 0 mirrors only the sky. */
export const glassMaterial = (
  plane: GlassPlane | undefined,
  mirror: number,
  glow: WindowGlow,
): GlassMaterial => {
  const eye = cameraPosition.sub(positionWorld).normalize();
  const facing = eye.dot(normalWorldGeometry).abs().clamp(0, 1);
  const mirrored = facing.oneMinus().pow(5).mul(0.9).add(0.08);
  const scene = plane !== undefined && mirror > 0 ? mirrorOf(plane, mirror) : undefined;
  const material = new MeshPhysicalNodeMaterial({ roughness: 0.03, metalness: 0, ior: 1.5 });
  Object.assign(material, {
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    // A pane's two faces have one order: no need of a pass for each.
    forceSinglePass: true,
    // What comes off the glass is added whole; only what is behind fades.
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    colorNode: vec3(0),
    opacityNode: mirrored.add(TINT).add(glow.mul(0.5)).clamp(0, 1),
    emissiveNode:
      scene === undefined ? GLOW.mul(glow) : scene.node.rgb.mul(mirrored).add(GLOW.mul(glow)),
    specularIntensity: scene === undefined ? 1 : 0,
    envMapIntensity: 1,
  });
  return { material, target: scene?.target, face: scene?.face ?? (() => undefined) };
};
