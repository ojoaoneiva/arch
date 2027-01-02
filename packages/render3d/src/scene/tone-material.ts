/**
 * The three.js material of the flat-tone styles (see tone-shader.ts), one for each kind of solid.
 * Its colours are uniforms: another ink, sun or selection recolours the scene without building
 * a single mesh again (M10.28).
 */
import {
  Color,
  DoubleSide,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector2,
  Vector3,
} from "three";
import type { Vec3 } from "@grafita/core";
import type { SolidMaterial } from "@grafita/views";
import type { StyleLook, ToneLook } from "./style-look.ts";
import { TONE_FRAGMENT, TONE_VERTEX } from "./tone-shader.ts";

/** Where the light comes from while no sun shines: over the viewer's left shoulder at iso. */
export const LAMP: Vec3 = { x: -0.45, y: -0.65, z: 0.61 };

/** Far below any model: no face takes the base's colour. */
const NO_BASE = -1e9;

interface ToneUniforms {
  readonly uSun: { readonly value: Vector3 };
  readonly uAcross: { readonly value: Vector2 };
  readonly uBaseTop: { value: number };
  readonly uTint: { readonly value: Color };
  readonly uTinted: { value: number };
  readonly uGround: { value: number };
}

export interface ToneMaterialOptions {
  readonly material: SolidMaterial;
  readonly opacity: number;
  readonly depthPush: number;
  readonly depthWrite: boolean;
}

const colour = (hex: number) => ({ value: new Color(hex) });

/** Glass, plants, frames and furniture keep their flat tone under a hatch. */
const PLAIN: ReadonlySet<SolidMaterial> = new Set([
  "glass",
  "vegetation",
  "furniture",
  "frame",
  "water",
]);
const ROOF: ReadonlySet<SolidMaterial> = new Set(["slab", "structure"]);

/** What a style leaves out draws nothing: no joints, no base, no patches. */
const NOTHING = {
  joints: { color: 0, size: 0 },
  base: { color: 0 },
  hatch: { ink: 0 },
  patches: [0, 0] as readonly [number, number],
};

const flag = (on: boolean) => ({ value: on ? 1 : 0 });

const jointed = (tones: ToneLook, material: SolidMaterial): boolean =>
  material === "floor" || (material === "terrain" && tones.hatch !== undefined);

const uniformsOf = (tones: ToneLook, { material, opacity }: ToneMaterialOptions) => {
  const { top, lit, shade, under, shadow } = tones.faces[material];
  const { joints, base, hatch, patches } = { ...NOTHING, ...tones };
  return {
    uTop: colour(top),
    uLit: colour(lit),
    uShade: colour(shade),
    uUnder: colour(under),
    uShadow: colour(shadow),
    uSun: { value: new Vector3(LAMP.x, LAMP.y, LAMP.z) },
    uOpacity: { value: opacity },
    uTint: colour(0),
    uTinted: { value: 0 },
    uJoint: colour(joints.color),
    uJointSize: { value: jointed(tones, material) ? joints.size : 0 },
    uBase: colour(base.color),
    uBaseTop: { value: NO_BASE },
    uPatchA: colour(patches[0]),
    uPatchB: colour(patches[1]),
    uGround: flag(material === "terrain"),
    uRoof: flag(ROOF.has(material)),
    uInk: colour(hatch.ink),
    uPlain: flag(PLAIN.has(material)),
    uAcross: { value: new Vector2(1, 0) },
  };
};

export const createToneMaterial = (
  tones: ToneLook,
  options: ToneMaterialOptions,
): ShaderMaterial => {
  const made = new ShaderMaterial({
    vertexShader: TONE_VERTEX,
    fragmentShader: TONE_FRAGMENT,
    uniforms: { ...UniformsUtils.clone(UniformsLib.lights), ...uniformsOf(tones, options) },
    defines: {
      ...(tones.hatch === undefined ? {} : { HATCH: 1 }),
      ...(tones.patches === undefined ? {} : { PATCHES: 1 }),
    },
    lights: true,
    clipping: true,
    transparent: options.opacity < 1,
    depthWrite: options.depthWrite,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: options.depthPush,
    polygonOffsetUnits: options.depthPush,
  });
  made.userData["toneOf"] = options.material;
  return made;
};

const uniformsIn = (material: unknown): (ToneUniforms & Record<string, unknown>) | undefined =>
  material instanceof ShaderMaterial && material.userData["toneOf"] !== undefined
    ? (material.uniforms as unknown as ToneUniforms & Record<string, unknown>)
    : undefined;

export interface ToneScene {
  /** Unit vector towards the light. */
  readonly sun: Vec3;
  /** The lowest height of the model, where its base starts. */
  readonly bottom: number;
  /** On plan, across the lines hatched on ceilings (a section turns them to its eye). */
  readonly across?: { readonly x: number; readonly y: number } | undefined;
}

/** Puts the light and the model's foot on a material of these styles; others are left alone. */
export const setToneScene = (material: unknown, look: StyleLook, scene: ToneScene): void => {
  const uniforms = uniformsIn(material);
  if (uniforms === undefined) return;
  uniforms.uSun.value.set(scene.sun.x, scene.sun.y, scene.sun.z);
  if (scene.across !== undefined) uniforms.uAcross.value.set(scene.across.x, scene.across.y);
  const base = look.tones?.base;
  uniforms.uBaseTop.value = base === undefined ? NO_BASE : scene.bottom + base.height;
};

/** The same material in the colours of another look (a new ink): nothing is rebuilt. */
export const recolourTone = (material: unknown, look: StyleLook): void => {
  const uniforms = uniformsIn(material);
  if (uniforms === undefined || look.tones === undefined) return;
  const kind = (material as ShaderMaterial).userData["toneOf"] as SolidMaterial;
  const { top, lit, shade, under, shadow } = look.tones.faces[kind];
  const next = { uTop: top, uLit: lit, uShade: shade, uUnder: under, uShadow: shadow };
  for (const [name, hex] of Object.entries(next))
    (uniforms[name] as { value: Color }).value.setHex(hex);
};

/** The ground takes a flat shadow like any floor, instead of the ground's own strokes. */
export const flattenGround = (material: unknown): void => {
  const uniforms = uniformsIn(material);
  if (uniforms !== undefined) uniforms.uGround.value = 0;
};

/** Mixes a colour into a material of these styles (the selection); whether it was one. */
export const tintTone = (material: unknown, color: number, amount: number): boolean => {
  const uniforms = uniformsIn(material);
  if (uniforms === undefined) return false;
  uniforms.uTint.value.setHex(color);
  uniforms.uTinted.value = amount;
  return true;
};
