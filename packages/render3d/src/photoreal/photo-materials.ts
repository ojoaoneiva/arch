/**
 * Materials for the path tracer (M11.17). It follows the light itself, so what the live views
 * imitate becomes plain physics: glass lets light through and bends it, water has a depth and a
 * colour it takes from the light on its way, a lamp's face shines. Shaders of the live views
 * (leaves in the wind, mirrors) mean nothing to it: only their maps and values are kept.
 */
import {
  Color,
  type Material,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
} from "three";
import type { Solid, SolidWater } from "@grafita/views";
import { MATERIAL_KEYS } from "../library/gpu/model-files.ts";
import { METRES_PER_MM } from "../realistic/realistic-geometry.ts";

const glass = (): Material =>
  new MeshPhysicalMaterial({ color: 0xf4faf8, roughness: 0, transmission: 1, ior: 1.5 });

/** Clear water: white where shallow, its own colour once the light has crossed `clarity`. */
const water = ({ color, clarity }: SolidWater): Material =>
  new MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.03,
    transmission: 1,
    ior: 1.33,
    attenuationColor: new Color(color),
    attenuationDistance: Math.max(0.05, clarity * METRES_PER_MM),
  });

/** Enough to read as lit; the light itself comes from the lamp (artificial-lights.ts). */
const LAMP = 3;

const lamp = (solid: Solid, night: number): Material => {
  const on = { auto: night, on: 1, off: 0 }[solid.lamp ?? "off"];
  const color = new Color().setRGB(...(solid.color ?? [1, 1, 1]), SRGBColorSpace);
  return new MeshStandardMaterial({
    color: 0xf2f0ea,
    roughness: 0.6,
    emissive: color,
    emissiveIntensity: LAMP * on,
  });
};

/** The maps and values of a live view's material, without its shaders. */
export const plainMaterial = (material: Material): Material => {
  const source = material as unknown as Record<string, unknown>;
  const values = Object.fromEntries(
    [...MATERIAL_KEYS, "vertexColors"]
      .filter((k) => source[k] !== undefined && source[k] !== null)
      .map((k) => [k, source[k]]),
  );
  return new MeshStandardMaterial(values);
};

/** What the light goes through, so a lamp behind it still lights what is in front. */
export const letsLightThrough = (solid: Solid | undefined): boolean =>
  solid !== undefined &&
  (solid.material === "glass" || solid.material === "water" || solid.lamp !== undefined);

/** The material for a solid's mesh or, without one, for a model's. */
export const photoMaterial = (
  solid: Solid | undefined,
  drawn: Material,
  night: number,
): Material => {
  if (solid?.water !== undefined) return water(solid.water);
  if (solid?.material === "glass") return glass();
  if (solid?.lamp !== undefined) return lamp(solid, night);
  return plainMaterial(drawn);
};
