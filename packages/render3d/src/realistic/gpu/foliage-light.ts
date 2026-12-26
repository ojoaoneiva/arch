/**
 * How sunlight lights leaves (experiment V1): a crown of leaf cards shaded like solid paper
 * reads flat and dark against the sun. Two approximations, as in real-time vegetation shaders:
 *
 * - **Crown normals** (`crownNormals`): each leaf's normal is bent towards the outside of an
 *   ellipsoid around the crown, so the crown shades as one volume (lit on the sun's side,
 *   darker on the far side) while each card keeps part of its own tilt. Written into the
 *   geometry once, so instancing turns them with each tree; the material then takes the
 *   geometry's normal as it is (`normalViewGeometry`), without the flip a two-sided card gets
 *   on its back face, which would point half the crown inwards.
 * - **Translucency** (`foliageLook`): light that goes through a leaf, added as emitted light,
 *   so it is no transparency (nothing behind shows through) and alphaTest stays as it was:
 *   - wrap lighting: the sun reaches a little past the line where a leaf turns away from it;
 *   - transmission: a leaf facing away from the sun still glows, in a lighter, yellower tint
 *     of its own colour (a frond against the sun turns yellow-green);
 *   - backlight: looking towards the sun through the crown, that glow is strongest.
 *   It does not know the shadow map, so it is kept faint: leaves in a building's shadow glow a
 *   little too.
 *
 * The sun comes in two uniforms that the scene sets with its light (realistic-scene.ts); all
 * leaves share one node graph, so they share their shaders.
 */
import { BufferAttribute, type BufferGeometry, Box3, Vector3 } from "three";
import type { MeshStandardNodeMaterial } from "three/webgpu";
import {
  cameraPosition,
  diffuseColor,
  dot,
  normalViewGeometry,
  normalWorld,
  positionWorld,
  pow,
  uniform,
} from "three/tsl";

/** Towards the sun (or the moon), scene space, unit length. */
const SUN_TOWARDS = uniform(new Vector3(0, 1, 0));
/** The light's colour times its intensity (linear); zero until a scene sets it. */
const SUN_RADIANCE = uniform(new Vector3(0, 0, 0));

/** How far past the terminator the sun wraps (0: plain Lambert). */
const WRAP = 0.4;
/** Strength of the wrapped light, which the shadow map does not dim. */
const WRAP_GAIN = 0.5;
const TRANSMISSION = 0.6;
const BACKLIGHT = 1.5;
/** Share of the crown's normal in a leaf's normal (0: the card's own). */
const CROWN_BEND = 0.45;

export const setFoliageSun = (
  towards: readonly [number, number, number],
  radiance: readonly [number, number, number],
): void => {
  SUN_TOWARDS.value.set(...towards).normalize();
  SUN_RADIANCE.value.set(...radiance);
};

const glow = (() => {
  const nl = dot(normalWorld, SUN_TOWARDS);
  const view = cameraPosition.sub(positionWorld).normalize();
  const wrap = nl
    .add(WRAP)
    .div(1 + WRAP)
    .clamp(0, 1)
    .sub(nl.clamp(0, 1));
  const through = nl.negate().clamp(0, 1);
  const behind = pow(dot(view, SUN_TOWARDS.negate()).clamp(0, 1), 4);
  // Light through a leaf is lighter and yellower than the light it reflects: the colour raised
  // to a power under 1 lifts the dark greens more than the bright ones.
  const tint = diffuseColor.rgb.pow(0.8).mul(1.5);
  const transmitted = tint.mul(
    through.mul(TRANSMISSION).add(behind.mul(through.add(0.3)).mul(BACKLIGHT)),
  );
  // Lambert's 1/π, as three's direct light uses, so the glow scales with the sun.
  return SUN_RADIANCE.mul(1 / Math.PI).mul(
    diffuseColor.rgb.mul(wrap.mul(WRAP_GAIN)).add(transmitted),
  );
})();

/** Leaf shading on a node material: crown normals as stored, plus the light through it. */
export const foliageLook = (material: MeshStandardNodeMaterial): void => {
  Object.assign(material, { normalNode: normalViewGeometry, emissiveNode: glow });
};

const radialOf = (p: Vector3, centre: Vector3, radii: Vector3): Vector3 =>
  // The normal of an ellipsoid: the offset divided by the squared radii.
  p.clone().sub(centre).divide(radii).divide(radii).normalize();

/** Bends the normals of the leaf geometries towards the outside of their common crown. */
export const crownNormals = (geometries: readonly BufferGeometry[]): void => {
  const box = new Box3();
  geometries.forEach((g) => {
    g.computeBoundingBox();
    if (g.boundingBox !== null) box.union(g.boundingBox);
  });
  if (box.isEmpty()) return;
  const centre = box.getCenter(new Vector3());
  const radii = box
    .getSize(new Vector3())
    .multiplyScalar(0.5)
    .max(new Vector3(0.05, 0.05, 0.05));
  const [p, n] = [new Vector3(), new Vector3()];
  for (const geometry of geometries) {
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal") as BufferAttribute | undefined;
    const out = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i += 1) {
      const radial = radialOf(p.fromBufferAttribute(position, i), centre, radii);
      if (normal === undefined) n.copy(radial);
      else n.fromBufferAttribute(normal, i);
      if (n.dot(radial) < 0) n.negate();
      n.lerp(radial, CROWN_BEND)
        .normalize()
        .toArray(out, i * 3);
    }
    geometry.setAttribute("normal", new BufferAttribute(out, 3));
  }
};
