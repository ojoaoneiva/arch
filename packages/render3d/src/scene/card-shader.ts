/**
 * Plants and people as flat drawings standing in the 3D view (M10.26, M10.27, ADR-074).
 *
 * Every drawing is a set of flat patches, turned to the camera by the vertex shader, so a
 * hundred palms cost one draw call. Which drawing shows depends on how steeply the camera
 * looks down (`t`, 0 at eye level, 90° from above): from the side, at 35°, or from above;
 * right around the change both are drawn, each on its share of the pixels, so it does not
 * jump; a camera seldom rests in so narrow a band.
 *
 * Where the points go:
 * - from the side, the drawing stands upright on the plant's base, facing the camera;
 * - at 35° the drawing already is the picture seen from there. It is also stood upright, but
 *   stretched by 1 / cos t, exactly what looking down shortens it by; so it looks right and still
 *   hides, and is hidden, as an upright plant would. What the picture has below the base lies on
 *   the ground in front of it instead, stretched by 1 / sin t;
 * - from above, it lies flat at two thirds of the plant's height, turned as the plant is.
 *
 * The shadow is drawn by the same shader from the sun's own camera, so each figure turns to the
 * sun for its shadow without any more work.
 */
export const ANGLES = ["side", "iso", "top"] as const;
export type CardAngle = (typeof ANGLES)[number];

/** Degrees at which the drawing changes, and how far around it both are seen. */
export const TO_ISO = 17;
export const TO_TOP = 60;
export const BLEND = 0.75;

/** How much of each drawing shows when the camera looks down by `degrees`; they add up to 1. */
export const shareOf = (angle: CardAngle, degrees: number, person: boolean): number => {
  const past = (limit: number): number =>
    Math.min(1, Math.max(0, (degrees - limit + BLEND) / (2 * BLEND)));
  const top = past(TO_TOP);
  if (angle === "top") return top;
  // A person has no drawing at 35°: the one from the side stands until the view from above.
  const iso = person ? 0 : past(TO_ISO) - top;
  return angle === "iso" ? iso : 1 - top - iso;
};

const PLACE = /* glsl */ `
attribute vec2 aTone;
attribute vec3 aBase;
/** Rotation, mirror times scale, height of the flat drawing. */
attribute vec3 aTurn;
/** Shade of its own, whether it is selected, and which way its drawing turns. */
attribute vec3 aLook;
varying vec2 vLook;
varying float vTone;
uniform float uFromAbove;
uniform float uPicture;
uniform float uWalks;

vec3 stand(vec2 p) {
  float size = abs(aTurn.y);
  vec3 right = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], 0.0) + vec3(1e-6, 0.0, 0.0));
  vec3 back = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  float turned = sign(aTurn.y);
  if (uFromAbove > 0.5) {
    vec2 q = vec2(p.x, p.y * turned) * size;
    float c = cos(aTurn.x);
    float s = sin(aTurn.x);
    return aBase + vec3(c * q.x - s * q.y, s * q.x + c * q.y, aTurn.z);
  }
  turned *= aLook.z;
  // A walker goes the way it faces, as far as a flat figure can.
  if (uWalks > 0.5) turned *= dot(vec2(cos(aTurn.x), sin(aTurn.x)), right.xy) < 0.0 ? -1.0 : 1.0;
  vec3 at = aBase + right * p.x * size * turned;
  if (uPicture < 0.5) return at + vec3(0.0, 0.0, p.y * size);
  if (p.y >= 0.0) return at + vec3(0.0, 0.0, p.y * size / max(length(back.xy), 0.3));
  vec2 near = normalize(back.xy + vec2(1e-6, 0.0));
  return at + vec3(near * (-p.y) * size / max(back.z, 0.25), 8.0);
}
`;

export const CARD_VERTEX = /* glsl */ `
${PLACE}
varying vec3 vView;
#include <common>
#include <clipping_planes_pars_vertex>
void main() {
  vec4 mvPosition = viewMatrix * vec4(stand(position.xy), 1.0);
  vView = mvPosition.xyz;
  vLook = aLook.xy;
  vTone = aTone.x;
  gl_Position = projectionMatrix * mvPosition;
  // Each patch lies a little before the one under it: only in depth, not on the screen.
  float lift = aTone.y * max(4.0, -0.0004 * mvPosition.z);
  vec4 nearer = projectionMatrix * (mvPosition + vec4(0.0, 0.0, lift, 0.0));
  gl_Position.z = nearer.z / nearer.w * gl_Position.w;
  #include <clipping_planes_vertex>
}
`;

/** Which pixels this drawing takes while two are seen: a fixed scatter, one the other's rest. */
const SCATTER = /* glsl */ `
uniform float uShare;
uniform float uFrom;
void scatter() {
  float n = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
  if (n < uFrom || n >= uFrom + uShare) discard;
}
`;

export const CARD_FRAGMENT = (tones: number): string => /* glsl */ `
uniform vec3 uTones[${String(tones)}];
uniform vec3 uAccent;
varying vec2 vLook;
varying float vTone;
${SCATTER}
#include <common>
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  scatter();
  vec3 tone = uTones[int(vTone + 0.5)] * vLook.x;
  gl_FragColor = vec4(mix(tone, uAccent, 0.45 * vLook.y), 1.0);
  #include <colorspace_fragment>
}
`;

/** What the edge pass reads: the figure's own id, facing the viewer, and its depth. */
export const CARD_SURFACE_FRAGMENT = /* glsl */ `
uniform float uId;
uniform float uSelectedId;
varying vec2 vLook;
varying vec3 vView;
${SCATTER}
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  scatter();
  gl_FragColor = vec4(0.0, 0.0, uId + uSelectedId * vLook.y, -vView.z);
}
`;

export const CARD_DEPTH_FRAGMENT = /* glsl */ `
${SCATTER}
#include <common>
#include <packing>
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  scatter();
  gl_FragColor = packDepthToRGBA(gl_FragCoord.z);
}
`;
