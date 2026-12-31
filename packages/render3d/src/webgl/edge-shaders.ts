/**
 * Shaders of the edge pass (M5C.4, M10.21). The first writes, for every pixel, what the surface
 * there is: its direction (the normal), which material it is and how far it lies. The second
 * looks at each pixel's neighbours and marks the pixel where those change, which is where the
 * shape bends or ends, one class of line per colour channel:
 *
 * - red, the contour: the building on one side, only background or terrain on the other. It is
 *   marked on both sides, so it comes out about two pixels wide;
 * - green, a jump: the depth leaps, one volume standing in front of another. A jump is a
 *   change from one pixel to the next far larger than on the other side; at a corner the
 *   depth bends but changes alike on both sides, so a corner is not taken for a jump;
 * - blue, a crease: the normal turns by more than about 25 degrees (a corner of the shape), or
 *   the material changes (a wall meeting a slab, a piece of furniture the floor);
 * - alpha, the occlusion: how deep in a recess the pixel lies. Two opposite neighbours whose
 *   middle is nearer than the pixel itself make a hollow there; on a flat face, at any slant,
 *   the middle falls on the pixel, so nothing darkens.
 *
 * The third lays the lines over the colour. A mark is one whole pixel, which would look jagged,
 * so each line is the weighted mean of the marks around the pixel. The mip levels of the marks
 * (averages over 8 by 8 pixels) tell where lines crowd together, as the windows of a building
 * seen from afar: there the soft lines fade, or they would merge into dark blots.
 *
 * Two walls of the same material that meet show one continuous face, with the same normal,
 * material and depth on both sides of the joint, so no line is drawn there: the walls read
 * as one piece, as on the reference board (an edge per solid drew every joint). Where the
 * hidden face between two pieces wins a pixel along the joint, that lone pixel is ignored.
 *
 * Geometry note: the normal comes from how the position changes from one pixel to the next
 * (dFdx and dFdy), so it is the face's own direction even where the mesh shares vertices
 * between faces (smoothed vertex normals would blur the corners). Depth across a flat face
 * is not linear on screen in perspective, but its inverse (1/z) is; the test uses 1/z there,
 * so a long floor seen at a grazing angle shows no false line. In the axonometric view the
 * depth itself is linear.
 */

export const GBUFFER_VERTEX = /* glsl */ `
varying vec3 vView;
#include <clipping_planes_pars_vertex>
void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vView = mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}
`;

export const GBUFFER_FRAGMENT = /* glsl */ `
uniform float uId;
varying vec3 vView;
#include <clipping_planes_pars_fragment>
vec2 octEncode(vec3 n) {
  n /= abs(n.x) + abs(n.y) + abs(n.z);
  if (n.z < 0.0) {
    vec2 s = vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0);
    n.xy = (1.0 - abs(n.yx)) * s;
  }
  return n.xy;
}
void main() {
  #include <clipping_planes_fragment>
  vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
  gl_FragColor = vec4(octEncode(n), uId, -vView.z);
}
`;

export const COMPOSITE_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** Reading the surface texture, shared by the two steps that look at neighbours. */
const SURFACE = /* glsl */ `
uniform sampler2D tSurface;
uniform vec2 uTexel;
uniform float uPerspective;
uniform float uSelected;
varying vec2 vUv;

vec4 at(vec2 o) { return texture2D(tSurface, vUv + o * uTexel); }
bool empty(vec4 s) { return s.b < 0.5; }
float materialOf(vec4 s) { return mod(s.b, uSelected); }
`;

export const LINES_FRAGMENT = /* glsl */ `
${SURFACE}
uniform float uDepthStep;
uniform float uScale;
uniform float uRatio;
uniform float uWide;
uniform float uOcclusion;
uniform float uFigures;

vec3 octDecode(vec2 e) {
  vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  float t = max(-n.z, 0.0);
  n.x += n.x >= 0.0 ? -t : t;
  n.y += n.y >= 0.0 ? -t : t;
  return normalize(n);
}

float depthOf(vec4 s) { return uPerspective > 0.5 ? 1.0 / max(s.a, 1.0) : s.a; }

/** Terrain (9) and plants (10) stand around the building; they do not take its outline. */
bool building(vec4 s) {
  float m = materialOf(s);
  return !empty(s) && (m < 8.5 || (m > 10.5 && m < 11.5));
}
/** The flat drawings of plants (12) and people (13). */
bool figure(vec4 s) { return materialOf(s) > 11.5; }
bool ground(vec4 s) { return empty(s) || abs(materialOf(s) - 9.0) < 0.5; }

/** The building ends between this pixel and the one at o. */
bool contour(vec4 c, vec2 o) {
  vec4 a = at(o * uRatio);
  return (building(c) && ground(a)) || (ground(c) && building(a));
}

/** The same face: same material and about the same direction. */
bool alike(vec4 p, vec4 q) {
  if (empty(p) || empty(q)) return empty(p) && empty(q);
  return abs(p.b - q.b) < 0.5 && dot(octDecode(p.rg), octDecode(q.rg)) > 0.9;
}

/**
 * A corner or a change of material between this pixel and the next ones along o. The change
 * must hold for two pixels: where two pieces of one wall meet, the hidden face between them
 * wins a pixel here and there along the joint, and a one-pixel speck is not an edge.
 */
bool crease(vec4 c, vec2 o) {
  vec4 a = at(o);
  if (empty(a) || figure(a)) return false;
  return !alike(c, a) && !alike(c, at(2.0 * o));
}

/** A pixel unlike both its neighbours along o, which are alike: a speck, not a face. */
bool speck(vec4 c, vec2 o) {
  vec4 a = at(o);
  vec4 b = at(-o);
  return alike(a, b) && !alike(a, c);
}

/** A jump in depth across this pixel; a narrow one is marked on the nearer side only. */
bool depthJump(vec4 c, vec2 o) {
  vec4 a = at(o);
  vec4 b = at(-o);
  if (uFigures < 0.5 && (figure(c) || figure(a) || figure(b))) return false;
  if (empty(c)) return uWide > 0.5 && (!empty(a) || !empty(b));
  if (empty(a) || empty(b)) return true;
  float ahead = abs(depthOf(a) - depthOf(c));
  float behind = abs(depthOf(c) - depthOf(b));
  float jump = max(ahead, behind);
  float relative = uPerspective > 0.5 ? jump * c.a : jump;
  // A corner bends the depth too, but on both sides alike; a jump is one side far larger.
  if (relative <= uDepthStep || jump <= 4.0 * min(ahead, behind)) return false;
  return uWide > 0.5 || c.a < (ahead > behind ? a.a : b.a);
}

/** How far, in millimetres, the middle of two opposite neighbours stands before the pixel. */
float hollow(vec4 c, vec2 o) {
  vec4 a = at(o);
  vec4 b = at(-o);
  if (empty(a) || empty(b)) return 0.0;
  if (uPerspective < 0.5) return c.a - (a.a + b.a) * 0.5;
  return ((1.0 / a.a + 1.0 / b.a) * 0.5 - 1.0 / c.a) * c.a * c.a;
}

/** Hollows of a few centimetres to half a metre darken; a far volume in front does not. */
float shade(float mm) { return smoothstep(15.0, 220.0, mm) * (1.0 - smoothstep(500.0, 1500.0, mm)); }

float occlusion(vec4 c) {
  if (uOcclusion <= 0.0 || !building(c)) return 0.0;
  float reach = 260.0 * (uPerspective > 0.5 ? uScale / max(c.a, 1.0) : uScale);
  if (reach < 1.5) return 0.0;
  float r = floor(min(reach, 40.0)) + 0.5;
  float d = r * 0.7;
  return 0.25 * (shade(hollow(c, vec2(r, 0.0))) + shade(hollow(c, vec2(0.0, r)))
    + shade(hollow(c, vec2(d, d))) + shade(hollow(c, vec2(d, -d))));
}

void main() {
  vec4 c = at(vec2(0.0));
  vec2 x = vec2(1.0, 0.0);
  vec2 y = vec2(0.0, 1.0);
  bool outline = contour(c, x) || contour(c, -x) || contour(c, y) || contour(c, -y);
  bool jump = !outline && (depthJump(c, x) || depthJump(c, y));
  bool lone = speck(c, x) || speck(c, y);
  bool corner = !outline && !jump && !empty(c) && !figure(c) && !lone && (crease(c, x) || crease(c, y));
  gl_FragColor = vec4(outline ? 1.0 : 0.0, jump ? 1.0 : 0.0, corner ? 1.0 : 0.0, occlusion(c));
}
`;

export const COMPOSITE_FRAGMENT = /* glsl */ `
${SURFACE}
struct Line { vec3 color; float strength; float relative; float fade; };
uniform sampler2D tColor;
uniform sampler2D tLines;
uniform Line uContour;
uniform Line uJump;
uniform Line uCrease;
uniform vec3 uAccent;
uniform float uOcclusion;
uniform float uGrain;

/** The paper's grain: fixed on the screen, as the sheet is. */
float grain(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z) - 0.5;
}

/** The darkest an inner line gets, #707070 as light. */
const float FLOOR = 0.162;

/** The marks around the pixel, nearer ones weighing more: a line with a smooth border. */
vec4 marks() {
  vec4 sum = vec4(0.0);
  for (int i = -1; i <= 1; i++)
    for (int j = -1; j <= 1; j++) {
      vec2 o = vec2(float(i), float(j));
      sum += textureLod(tLines, vUv + o * uTexel, 0.0) * (i == 0 ? 2.0 : 1.0) * (j == 0 ? 2.0 : 1.0);
    }
  return sum / 16.0;
}

vec3 lay(vec3 face, Line line, float amount, float crowd) {
  vec3 darker = max(face * line.color, min(face, vec3(FLOOR)));
  vec3 target = line.relative > 0.5 ? darker : line.color;
  float fade = 1.0 - line.fade * smoothstep(0.22, 0.6, crowd);
  return mix(face, target, clamp(amount, 0.0, 1.0) * line.strength * fade);
}

bool selectedAt(vec2 o) { return at(o).b >= uSelected; }

/** Where the selection starts or ends: its outline is drawn in the accent colour. */
bool selectionEdge() {
  bool c = selectedAt(vec2(0.0));
  return c != selectedAt(vec2(1.0, 0.0)) || c != selectedAt(vec2(-1.0, 0.0))
    || c != selectedAt(vec2(0.0, 1.0)) || c != selectedAt(vec2(0.0, -1.0));
}

void main() {
  vec4 line = marks();
  vec4 around = textureLod(tLines, vUv, 3.0);
  float crowd = around.g + around.b;
  vec3 color = texture2D(tColor, vUv).rgb;
  color *= 1.0 - uOcclusion * textureLod(tLines, vUv, 1.5).a;
  color = lay(color, uCrease, line.b * 1.7, crowd);
  color = lay(color, uJump, line.g * 1.7, crowd);
  color = lay(color, uContour, line.r * 1.25, 0.0);
  color *= 1.0 + 2.0 * uGrain * grain(floor(gl_FragCoord.xy));
  if (selectionEdge()) color = uAccent;
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;
