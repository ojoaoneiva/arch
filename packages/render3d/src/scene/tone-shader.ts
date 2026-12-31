/**
 * The shader of the flat-tone styles (M10.19, M10.22, M10.25, M10.28).
 *
 * Each face takes one tone by its direction: top, turned to the light, turned away, or turned
 * down. The direction is the face's own (how the position changes from one pixel to the next),
 * so shared vertices never blur a corner; a curved surface goes smoothly from lit to shade.
 * The sun only adds its shadow, in a flat colour, on the faces it could light.
 *
 * The hatch (Brutalista) belongs to the surface: its lines follow the model's own axes, so they
 * do not swim over it while the camera turns. What stays constant is their density on the
 * screen: the spacing is a power of two of a base length, chosen from how many millimetres a
 * pixel covers there; between two powers every other line fades out, so the spacing doubles
 * without a jump and never closes into a stain or moiré.
 */

export const TONE_VERTEX = /* glsl */ `
varying vec3 vWorld;
#include <common>
#include <shadowmap_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  #include <clipping_planes_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
}
`;

const HATCH = /* glsl */ `
uniform vec3 uInk;
uniform float uPlain;
uniform vec2 uAcross;

/** Lines at every multiple of u, about \`every\` pixels apart and \`width\` pixels wide. */
float strokes(float u, float mm, float every, float width) {
  float level = log2(max(mm * every, 0.01));
  float f = fract(level);
  float s = exp2(floor(level));
  float i = floor(u / s + 0.5);
  float d = abs(u - i * s) / mm;
  float line = 1.0 - smoothstep(width * 0.5 - 0.5, width * 0.5 + 0.5, d);
  return line * (mod(abs(i), 2.0) > 0.5 ? 1.0 - f : 1.0);
}

/** Sparse dots, one in each cell of the same doubling grid. */
float stipple(vec2 p, float mm) {
  float level = log2(max(mm * 9.0, 0.01));
  float s = exp2(floor(level));
  vec2 cell = floor(p / s);
  vec2 at = (cell + 0.2 + 0.6 * vec2(hash(cell), hash(cell + 17.0))) * s;
  float keep = step(0.25 + 0.6 * fract(level), hash(cell + 5.0));
  return keep * (1.0 - smoothstep(0.5, 1.1, distance(p, at) / mm));
}

vec3 engrave(vec3 paper, vec3 n, float lit, float dark) {
  vec3 mm = max(fwidth(vWorld), vec3(1e-3));
  float along = abs(n.x) > abs(n.y) ? vWorld.y : vWorld.x;
  float alongMm = abs(n.x) > abs(n.y) ? mm.y : mm.x;
  vec3 made;
  if (uGround > 0.5) {
    // The ground's shadow: thick strokes along one axis, their width and ends uneven.
    float rough = noise(vec2(vWorld.x / 2600.0, floor(vWorld.y / 180.0)));
    float inside = smoothstep(0.15 + 0.5 * rough, 0.35 + 0.5 * rough, dark);
    float ink = strokes(vWorld.y, mm.y, 5.0, 3.1 + 1.6 * rough);
    made = mix(paper, uInk, ink * inside);
  } else if (n.z > 0.5) {
    vec3 dotted = mix(paper, uInk, uRoof * 0.75 * stipple(vWorld.xy, max(mm.x, mm.y)));
    made = mix(dotted, uShadow, dark);
  } else if (n.z < -0.5) {
    float across = dot(vWorld.xy, uAcross);
    made = mix(paper, uInk, 0.9 * strokes(across, max(fwidth(across), 1e-3), 3.0, 1.25));
  } else {
    float ink = strokes(along, alongMm, mix(3.0, 4.4, lit), mix(1.35, 1.0, lit));
    made = mix(mix(paper, uInk, 0.95 * ink), uShadow, dark);
  }
  return made;
}
`;

export const TONE_FRAGMENT = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uUnder;
uniform vec3 uShadow;
uniform vec3 uSun;
uniform float uOpacity;
uniform vec3 uTint;
uniform float uTinted;
uniform vec3 uJoint;
uniform float uJointSize;
uniform vec3 uBase;
uniform float uBaseTop;
uniform vec3 uPatchA;
uniform vec3 uPatchB;
uniform float uGround;
uniform float uRoof;
varying vec3 vWorld;
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
#include <clipping_planes_pars_fragment>

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}

/** Lines of a square grid; they fade out before they crowd together. */
float joints(vec2 p, float size) {
  vec2 mm = max(fwidth(p), vec2(1e-3));
  vec2 d = abs(p - floor(p / size + 0.5) * size) / mm;
  float line = 1.0 - smoothstep(0.3, 1.0, min(d.x, d.y));
  return line * (1.0 - smoothstep(size / 14.0, size / 5.0, max(mm.x, mm.y)));
}
#ifdef HATCH
${HATCH}
#endif

void main() {
  #include <clipping_planes_fragment>
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  float turned = dot(n.xy, uSun.xy) / max(length(n.xy) * length(uSun.xy), 1e-4);
  // Among the faces turned away, those beside the light are paler: two shaded sides differ.
  float beside = dot(n.xy, vec2(uSun.y, -uSun.x)) / max(length(n.xy) * length(uSun.xy), 1e-4);
  float lit = max(smoothstep(-0.12, 0.12, turned), 0.55 * smoothstep(-0.35, 0.35, beside));
  vec3 tone = mix(uShade, uLit, lit);
  tone = mix(tone, uTop, smoothstep(0.35, 0.75, n.z));
  tone = mix(tone, uUnder, smoothstep(0.35, 0.75, -n.z));
  if (abs(n.z) < 0.35 && vWorld.z < uBaseTop) tone = uBase;
  #ifdef PATCHES
  if (uGround > 0.5) {
    float land = 0.65 * noise(vWorld.xy / 6500.0) + 0.35 * noise(vWorld.xy / 2100.0 + 7.0);
    tone = mix(tone, uPatchA, step(0.48, land));
    tone = mix(tone, uPatchB, step(0.62, land));
  }
  #endif
  // A face turned from the sun is already in its shade: only the others take a shadow.
  float dark = (1.0 - getShadowMask()) * step(0.02, dot(n, uSun));
  float seam = uJointSize > 0.0 && n.z > 0.7 ? joints(vWorld.xy, uJointSize) : 0.0;
  #ifdef HATCH
  tone = mix(tone, uJoint, seam);
  if (uPlain < 0.5) tone = engrave(tone, n, lit, dark);
  // The joints run light over the shadow's strokes.
  tone = mix(tone, uJoint, seam * 0.8 * dark);
  #else
  tone = mix(mix(tone, uJoint, seam), uShadow, dark);
  #endif
  tone = mix(tone, uTint, uTinted);
  gl_FragColor = vec4(tone, uOpacity);
  #include <colorspace_fragment>
}
`;
