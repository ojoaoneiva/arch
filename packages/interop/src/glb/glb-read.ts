/**
 * Reads a glTF binary (.glb) chosen by the user (M8, ADR-063). The file is hostile input
 * (SEC-21): this runs in a worker, checks the container (magic, version, declared length, the
 * JSON and BIN chunks), checks the JSON against a schema and limits, and refuses what would
 * reach outside the file (a buffer or image `uri`: no other file, no network) or need a
 * decoder the app does not run (Draco, meshopt, Basis: all WebAssembly). The renderer later
 * draws the same bytes with three.js.
 *
 * Footprint without reading the vertices: every POSITION accessor must carry its bounding box
 * (min and max, glTF 2.0), so the eight corners of each box, through its node's transforms,
 * bound the model; their convex hull seen from above is the footprint (metres → mm; plan x is
 * glTF x, plan y is −z), centred on itself with the base at zero, as the app centres the model.
 */
import { err, ok, type Result } from "@grafita/core";
import { simplifiedHull } from "../skp/skp-outline.ts";
import {
  GLB_EXTENSIONS,
  GLB_LIMITS,
  GLB_MAX_BYTES,
  type GlbError,
  type GlbImport,
} from "./glb-types.ts";
import { gltfSchema, type Gltf } from "./gltf-schema.ts";
import { cornersOf, sceneNodes, type Corner } from "./glb-bounds.ts";

const MAGIC = 0x46546c67; // "glTF"
const JSON_CHUNK = 0x4e4f534a; // "JSON"
const BIN_CHUNK = 0x004e4942; // "BIN\0"

type Read<T> = Result<T, GlbError>;

const chunks = (bytes: Uint8Array): Read<{ json: Uint8Array; bin: boolean }> => {
  if (bytes.byteLength < 20) return err("corrupt");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== MAGIC || view.getUint32(4, true) !== 2) return err("corrupt");
  if (view.getUint32(8, true) !== bytes.byteLength) return err("corrupt");
  const length = view.getUint32(12, true);
  if (view.getUint32(16, true) !== JSON_CHUNK || 20 + length > bytes.byteLength)
    return err("corrupt");
  if (length > GLB_LIMITS.json) return err("too-large");
  const after = 20 + length;
  const bin = after + 8 <= bytes.byteLength && view.getUint32(after + 4, true) === BIN_CHUNK;
  return ok({ json: bytes.subarray(20, after), bin });
};

const parsed = (json: Uint8Array): Read<Gltf> => {
  try {
    const result = gltfSchema.safeParse(JSON.parse(new TextDecoder().decode(json)));
    return result.success ? ok(result.data) : err("corrupt");
  } catch {
    return err("corrupt");
  }
};

/** Nothing outside the file: no buffer or image named by a URI (a path, a URL, data:). */
const selfContained = (gltf: Gltf): boolean =>
  (gltf.buffers ?? []).every((b) => b.uri === undefined) &&
  (gltf.images ?? []).every((i) => i.uri === undefined);

const EXTENSIONS: ReadonlySet<string> = new Set(GLB_EXTENSIONS);

const supported = (gltf: Gltf): boolean =>
  (gltf.extensionsRequired ?? []).every((e) => EXTENSIONS.has(e));

const withinLimits = (gltf: Gltf): boolean =>
  (
    [
      [gltf.nodes, GLB_LIMITS.nodes],
      [gltf.meshes, GLB_LIMITS.meshes],
      [gltf.accessors, GLB_LIMITS.accessors],
      [gltf.images, GLB_LIMITS.images],
      [gltf.materials, GLB_LIMITS.materials],
    ] as const
  ).every(([list, most]) => (list?.length ?? 0) <= most);

/** Why a parsed file is refused, or undefined when it is fit to read. */
const refusal = (gltf: Gltf, bin: boolean): GlbError | undefined => {
  if (!selfContained(gltf)) return "external";
  if (!supported(gltf)) return "unsupported";
  if (!withinLimits(gltf)) return "too-large";
  if ((gltf.buffers?.length ?? 0) > 0 && !bin) return "corrupt";
  return undefined;
};

const footprint = (corners: readonly Corner[]): Read<Omit<GlbImport, "data">> => {
  if (corners.length === 0) return err("corrupt");
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  const zs = corners.map((c) => c[2]);
  const [cx, cz] = [
    (Math.min(...xs) + Math.max(...xs)) / 2,
    (Math.min(...zs) + Math.max(...zs)) / 2,
  ];
  const height = (Math.max(...ys) - Math.min(...ys)) * 1000;
  const plan = corners.map((c) => ({ x: (c[0] - cx) * 1000, y: -(c[2] - cz) * 1000 }));
  const outline = simplifiedHull(plan, 64).map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
  if (outline.length < 3 || !(height > 0)) return err("corrupt");
  return ok({ outline, height: Math.min(height, 1_000_000) });
};

export const readGlb = (bytes: Uint8Array): Read<GlbImport> => {
  if (bytes.byteLength > GLB_MAX_BYTES) return err("too-large");
  const container = chunks(bytes);
  if (!container.ok) return container;
  const gltf = parsed(container.value.json);
  if (!gltf.ok) return gltf;
  const refused = refusal(gltf.value, container.value.bin);
  if (refused !== undefined) return err(refused);
  const nodes = sceneNodes(gltf.value, GLB_LIMITS.depth);
  if (nodes === undefined) return err("corrupt");
  const shape = footprint(cornersOf(gltf.value, nodes));
  return shape.ok ? ok({ data: bytes as Uint8Array<ArrayBuffer>, ...shape.value }) : shape;
};
