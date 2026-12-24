/**
 * Shaders of the edge pass (M5C.4). The first writes, for every pixel, what the surface there
 * is: its direction (the normal), which material it is and how far it lies. The second looks
 * at each pixel's neighbours and darkens the pixel where those change, which is where the
 * shape bends or ends:
 *
 * - the normal turns by more than about 25 degrees: a corner of the shape (a crease);
 * - the material changes: where a wall meets a slab, or a piece of furniture the floor;
 * - the depth jumps: the outline of a volume against what is behind it (the silhouette),
 *   drawn on both sides of the jump, so it comes out thicker than a crease. A jump is a
 *   change from one pixel to the next far larger than on the other side; at a corner the
 *   depth bends but changes alike on both sides, so a corner is not taken for a jump.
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

export const COMPOSITE_FRAGMENT = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tSurface;
uniform vec2 uTexel;
uniform float uPerspective;
uniform float uDepthStep;
uniform vec3 uEdge;
uniform float uStrength;
varying vec2 vUv;

vec3 octDecode(vec2 e) {
  vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  float t = max(-n.z, 0.0);
  n.x += n.x >= 0.0 ? -t : t;
  n.y += n.y >= 0.0 ? -t : t;
  return normalize(n);
}

bool empty(vec4 s) { return s.b < 0.5; }

float depthOf(vec4 s) { return uPerspective > 0.5 ? 1.0 / max(s.a, 1.0) : s.a; }

vec4 at(vec2 o) { return texture2D(tSurface, vUv + o); }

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
  if (empty(a)) return false;
  return !alike(c, a) && !alike(c, at(2.0 * o));
}

/** A pixel unlike both its neighbours along o, which are alike: a speck, not a face. */
bool speck(vec4 c, vec2 o) {
  vec4 a = at(o);
  vec4 b = at(-o);
  return alike(a, b) && !alike(a, c);
}

/** A jump in depth, or the model's outline against the background, across this pixel. */
bool depthJump(vec4 c, vec2 o) {
  vec4 a = texture2D(tSurface, vUv + o);
  vec4 b = texture2D(tSurface, vUv - o);
  if (empty(c)) return !empty(a) || !empty(b);
  if (empty(a) || empty(b)) return true;
  float ahead = abs(depthOf(a) - depthOf(c));
  float behind = abs(depthOf(c) - depthOf(b));
  float jump = max(ahead, behind);
  float relative = uPerspective > 0.5 ? jump * c.a : jump;
  // A corner bends the depth too, but on both sides alike; a jump is one side far larger.
  return relative > uDepthStep && jump > 4.0 * min(ahead, behind);
}

void main() {
  vec4 c = texture2D(tSurface, vUv);
  vec2 x = vec2(uTexel.x, 0.0);
  vec2 y = vec2(0.0, uTexel.y);
  bool edge = depthJump(c, x) || depthJump(c, y);
  bool lone = speck(c, x) || speck(c, y);
  if (!edge && !empty(c) && !lone) edge = crease(c, x) || crease(c, y);
  vec4 color = texture2D(tColor, vUv);
  gl_FragColor = vec4(edge ? mix(color.rgb, uEdge, uStrength) : color.rgb, 1.0);
  #include <colorspace_fragment>
}
`;
