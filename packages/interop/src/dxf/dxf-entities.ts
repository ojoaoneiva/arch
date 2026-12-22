/**
 * DXF entities → element bodies. A Placement is the similarity transform of the current block
 * insert chain (units scale × insert scale, rotation, translation, optional mirror); top-level
 * entities use the unit scale alone.
 */
import { z } from "zod";
import { DXF_LIMITS, dxfPoint, type ImportedBody } from "./dxf-types.ts";

export interface Placement {
  readonly scale: number;
  readonly rotation: number;
  readonly dx: number;
  readonly dy: number;
  readonly mirrored: boolean;
}

export interface Walk {
  readonly blocks: Readonly<Record<string, { readonly entities?: readonly unknown[] }>>;
  readonly bodies: ImportedBody[];
  readonly skipped: Map<string, number>;
  readonly depth: number;
}

type P = { readonly x: number; readonly y: number };

const place = (m: Placement, p: P): P => {
  const x = p.x * m.scale * (m.mirrored ? -1 : 1);
  const y = p.y * m.scale;
  const c = Math.cos(m.rotation);
  const s = Math.sin(m.rotation);
  return { x: x * c - y * s + m.dx, y: x * s + y * c + m.dy };
};

/** Angle of a direction after the placement (mirror reflects across the block's y axis). */
const placeAngle = (m: Placement, angle: number): number =>
  (m.mirrored ? Math.PI - angle : angle) + m.rotation;

const finite = z.number();
const base = { layer: z.string().max(255).optional() };
const lineSchema = z.object({ ...base, vertices: z.array(dxfPoint).length(2) });
const polySchema = z.object({
  ...base,
  vertices: z
    .array(dxfPoint.extend({ bulge: finite.optional() }))
    .min(2)
    .max(100_000),
  shape: z.boolean().optional(),
});
const circleSchema = z.object({ ...base, center: dxfPoint, radius: finite.positive() });
const arcSchema = circleSchema.extend({ startAngle: finite, endAngle: finite });
const textSchema = z.object({
  ...base,
  startPoint: dxfPoint.optional(),
  position: dxfPoint.optional(),
  textHeight: finite.positive().optional(),
  height: finite.positive().optional(),
  text: z.string(),
  rotation: finite.optional(),
});
const insertSchema = z.object({
  name: z.string().max(255),
  position: dxfPoint,
  xScale: finite.optional(),
  yScale: finite.optional(),
  rotation: finite.optional(),
});

const BULGE_CHORDS = 8;

/** Points of a bulged segment: bulge = tan(θ/4), θ the arc's included angle (signed). */
const bulgePoints = (a: P, b: P, bulge: number): P[] => {
  const theta = 4 * Math.atan(bulge);
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  if (chord === 0 || Math.abs(bulge) < 1e-9) return [];
  const radius = chord / (2 * Math.sin(theta / 2));
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const toCenter = radius * Math.cos(theta / 2);
  const center = {
    x: mid.x - ((b.y - a.y) / chord) * toCenter,
    y: mid.y + ((b.x - a.x) / chord) * toCenter,
  };
  const start = Math.atan2(a.y - center.y, a.x - center.x);
  const r = Math.abs(radius);
  return Array.from({ length: BULGE_CHORDS - 1 }, (_, i) => {
    const angle = start + (theta * (i + 1)) / BULGE_CHORDS;
    return { x: center.x + r * Math.cos(angle), y: center.y + r * Math.sin(angle) };
  });
};

const polyline = (e: z.infer<typeof polySchema>, m: Placement): ImportedBody => {
  const raw: P[] = [];
  const vs = e.vertices;
  vs.forEach((v, i) => {
    raw.push(v);
    const next = vs[(i + 1) % vs.length];
    const last = i === vs.length - 1;
    if (next !== undefined && v.bulge !== undefined && (!last || e.shape === true)) {
      raw.push(...bulgePoints(v, next, v.bulge));
    }
  });
  const points = raw.map((p) => place(m, p));
  return {
    kind: "polyline",
    props: { points, closed: e.shape === true && points.length >= 3 },
    layer: e.layer,
  };
};

/** Where, how tall and what a TEXT or MTEXT says; undefined when any part is missing. */
const textParts = (
  data: z.infer<typeof textSchema>,
): { at: P; height: number; text: string } | undefined => {
  const at = data.startPoint ?? data.position;
  const height = data.textHeight ?? data.height;
  const text = plainText(data.text);
  return at === undefined || height === undefined || text === "" ? undefined : { at, height, text };
};

/** MTEXT formatting (\P paragraphs, {\f...;} fonts, \~ spaces) reduced to plain text. */
const plainText = (text: string): string =>
  text
    .replace(/\\P/g, " ")
    .replace(/\\[A-Za-z][^;\\{}]*;/g, "")
    .replace(/\\~/g, " ")
    .replace(/[{}]/g, "")
    .slice(0, DXF_LIMITS.text)
    .trim();

type Reader = (entity: unknown, m: Placement) => ImportedBody | undefined;

const READERS: Readonly<Record<string, Reader>> = {
  LINE: (entity, m) => {
    const e = lineSchema.safeParse(entity);
    if (!e.success) return undefined;
    const [a, b] = e.data.vertices as [P, P];
    return {
      kind: "detail-line",
      props: { start: place(m, a), end: place(m, b) },
      layer: e.data.layer,
    };
  },
  LWPOLYLINE: (entity, m) => {
    const e = polySchema.safeParse(entity);
    return e.success ? polyline(e.data, m) : undefined;
  },
  CIRCLE: (entity, m) => {
    const e = circleSchema.safeParse(entity);
    if (!e.success) return undefined;
    return {
      kind: "circle",
      props: { center: place(m, e.data.center), radius: e.data.radius * m.scale },
      layer: e.data.layer,
    };
  },
  ARC: (entity, m) => {
    const e = arcSchema.safeParse(entity);
    if (!e.success) return undefined;
    const TAU = 2 * Math.PI;
    const sweep = (((e.data.endAngle - e.data.startAngle) % TAU) + TAU) % TAU;
    const start = m.mirrored ? placeAngle(m, e.data.endAngle) : placeAngle(m, e.data.startAngle);
    if (sweep === 0) return undefined;
    return {
      kind: "arc",
      props: {
        center: place(m, e.data.center),
        radius: e.data.radius * m.scale,
        startAngle: Math.atan2(Math.sin(start), Math.cos(start)),
        sweep,
      },
      layer: e.data.layer,
    };
  },
  TEXT: (entity, m) => {
    const e = textSchema.safeParse(entity);
    if (!e.success) return undefined;
    const parts = textParts(e.data);
    if (parts === undefined) return undefined;
    const { at, height, text } = parts;
    const rotation = placeAngle(m, ((e.data.rotation ?? 0) * Math.PI) / 180);
    return {
      kind: "text",
      props: {
        position: place(m, at),
        text,
        height: height * m.scale,
        rotation: Math.atan2(Math.sin(rotation), Math.cos(rotation)),
      },
      layer: e.data.layer,
    };
  },
};
const ALIASES: Readonly<Record<string, string>> = { POLYLINE: "LWPOLYLINE", MTEXT: "TEXT" };

const insertPlacement = (
  insert: z.infer<typeof insertSchema>,
  m: Placement,
): Placement | undefined => {
  const sx = insert.xScale ?? 1;
  const sy = insert.yScale ?? 1;
  // Only uniform scales (possibly mirrored) map to our similarity transforms.
  if (sx === 0 || Math.abs(Math.abs(sx) - Math.abs(sy)) > 1e-9 * Math.abs(sx)) return undefined;
  // (sx, sy) with sy < 0 is a mirror of x followed by a half turn; both negative, a half turn.
  const turn = ((insert.rotation ?? 0) * Math.PI) / 180 + (sy < 0 ? Math.PI : 0);
  const origin = place(m, insert.position);
  // A mirror in the parent reverses the turning direction of everything inside it.
  return {
    scale: m.scale * Math.abs(sy),
    rotation: m.rotation + (m.mirrored ? -turn : turn),
    dx: origin.x,
    dy: origin.y,
    mirrored: m.mirrored !== sx * sy < 0,
  };
};

const count = (walk: Walk, type: string): void => {
  walk.skipped.set(type, (walk.skipped.get(type) ?? 0) + 1);
};

/** Adds the bodies of `entities`; false when the body limit was reached (truncated). */
export const entityBodies = (entities: readonly unknown[], m: Placement, walk: Walk): boolean => {
  for (const entity of entities) {
    if (walk.bodies.length >= DXF_LIMITS.bodies) return false;
    const raw = (entity as { type?: unknown }).type;
    const type = typeof raw === "string" ? raw.slice(0, 40) : "";
    if (type === "INSERT") {
      if (!insertBodies(entity, m, walk)) return false;
      continue;
    }
    const body = READERS[ALIASES[type] ?? type]?.(entity, m);
    if (body === undefined) count(walk, type);
    else walk.bodies.push(body.layer === undefined ? { kind: body.kind, props: body.props } : body);
  }
  return true;
};

const insertBodies = (entity: unknown, m: Placement, walk: Walk): boolean => {
  const insert = insertSchema.safeParse(entity);
  const block = insert.success ? walk.blocks[insert.data.name] : undefined;
  const placement = insert.success ? insertPlacement(insert.data, m) : undefined;
  if (block === undefined || placement === undefined || walk.depth >= DXF_LIMITS.blockDepth) {
    count(walk, "INSERT");
    return true;
  }
  return entityBodies(block.entities ?? [], placement, { ...walk, depth: walk.depth + 1 });
};
