/**
 * Imported 3D objects (M4.11, ADR-036) keep their triangles in a project asset: a small binary
 * layout of coloured groups, in millimetres, Z up. A project file is hostile input (SEC-21), so
 * decoding checks every count against the bytes left and every index against its group.
 *
 * Layout, little endian: "GMS1", u32 group count; per group r, g, b, 0 (u8), u32 vertex count,
 * u32 index count, f32 x y z per vertex, u32 per index.
 */
import { fromBase64, toBase64 } from "./base64.ts";

export const MESH_MIME = "model/vnd.grafita.mesh";

export const MESH_LIMITS = { groups: 256, vertices: 1_000_000, triangles: 500_000 } as const;
/** Largest coordinate accepted, in millimetres (10 km). */
export const MESH_MAX_COORDINATE = 10_000_000;

export interface MeshGroup {
  /** sRGB, 0 to 255. */
  readonly color: readonly [number, number, number];
  readonly positions: readonly number[];
  readonly indices: readonly number[];
}

export type Triple = readonly [number, number, number];

/**
 * Consecutive (x, y, z) of a flat list. Lists here are validated (length a multiple of three),
 * so every read is in range.
 */
export const triples = (values: ArrayLike<number>): Triple[] => {
  const out: Triple[] = [];
  for (let i = 0; i + 2 < values.length; i += 3)
    out.push([Number(values[i]), Number(values[i + 1]), Number(values[i + 2])]);
  return out;
};

const MAGIC = [0x47, 0x4d, 0x53, 0x31];
const HEADER = 8;
const GROUP_HEADER = 12;

const groupBytes = (g: MeshGroup): number =>
  GROUP_HEADER + g.positions.length * 4 + g.indices.length * 4;

const writeGroup = (view: DataView, at: number, g: MeshGroup): number => {
  g.color.forEach((c, i) => {
    view.setUint8(at + i, Math.max(0, Math.min(255, Math.round(c))));
  });
  view.setUint32(at + 4, g.positions.length / 3, true);
  view.setUint32(at + 8, g.indices.length, true);
  let cursor = at + GROUP_HEADER;
  for (const p of g.positions) {
    view.setFloat32(cursor, p, true);
    cursor += 4;
  }
  for (const index of g.indices) {
    view.setUint32(cursor, index, true);
    cursor += 4;
  }
  return cursor;
};

export const encodeMesh = (groups: readonly MeshGroup[]): string => {
  const bytes = new Uint8Array(HEADER + groups.reduce((n, g) => n + groupBytes(g), 0));
  const view = new DataView(bytes.buffer);
  bytes.set(MAGIC, 0);
  view.setUint32(4, groups.length, true);
  groups.reduce((at, g) => writeGroup(view, at, g), HEADER);
  return toBase64(bytes);
};

interface Totals {
  readonly vertices: number;
  readonly triangles: number;
}

const readGroup = (
  view: DataView,
  at: number,
  before: Totals,
): { group: MeshGroup; next: number; totals: Totals } | undefined => {
  if (at + GROUP_HEADER > view.byteLength) return undefined;
  const vertices = view.getUint32(at + 4, true);
  const count = view.getUint32(at + 8, true);
  const totals = { vertices: before.vertices + vertices, triangles: before.triangles + count / 3 };
  const next = at + GROUP_HEADER + vertices * 12 + count * 4;
  const tooMany =
    totals.vertices > MESH_LIMITS.vertices || totals.triangles > MESH_LIMITS.triangles;
  if (tooMany || count % 3 !== 0 || next > view.byteLength) return undefined;
  const positions = Array.from({ length: vertices * 3 }, (_, i) =>
    view.getFloat32(at + GROUP_HEADER + i * 4, true),
  );
  const base = at + GROUP_HEADER + vertices * 12;
  const indices = Array.from({ length: count }, (_, i) => view.getUint32(base + i * 4, true));
  const valid =
    positions.every((p) => Number.isFinite(p) && Math.abs(p) <= MESH_MAX_COORDINATE) &&
    indices.every((index) => index < vertices);
  const color = [view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2)] as const;
  return valid ? { group: { color, positions, indices }, next, totals } : undefined;
};

/** The groups of a mesh asset, or undefined when the data is not a valid mesh. */
export const decodeMesh = (data: string): readonly MeshGroup[] | undefined => {
  const bytes = fromBase64(data);
  if (bytes === undefined || bytes.length < HEADER) return undefined;
  if (!MAGIC.every((b, i) => bytes[i] === b)) return undefined;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getUint32(4, true);
  if (count > MESH_LIMITS.groups) return undefined;
  let totals: Totals = { vertices: 0, triangles: 0 };
  const groups: MeshGroup[] = [];
  let at = HEADER;
  for (let i = 0; i < count; i += 1) {
    const read = readGroup(view, at, totals);
    if (read === undefined) return undefined;
    groups.push(read.group);
    at = read.next;
    totals = read.totals;
  }
  return at === bytes.length ? groups : undefined;
};
