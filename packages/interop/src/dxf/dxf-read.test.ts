/** The reader on hand-written DXF: blocks, units, bulges, MTEXT, limits and code pages. */
import { describe, expect, it } from "vitest";
import { decodeDxf, readDxf } from "./dxf-read.ts";

/** Group code / value pairs, one per line, as DXF stores them. */
const dxf = (...pairs: readonly (readonly [number, string | number])[]): string =>
  pairs.map(([code, value]) => `${String(code)}\n${String(value)}`).join("\n") + "\n";

const header = (units: number): (readonly [number, string | number])[] => [
  [0, "SECTION"],
  [2, "HEADER"],
  [9, "$INSUNITS"],
  [70, units],
  [0, "ENDSEC"],
];

const block = (name: string, ...entities: (readonly [number, string | number])[]) => [
  [0, "BLOCK"] as const,
  [8, "0"] as const,
  [2, name] as const,
  [70, 0] as const,
  [10, 0] as const,
  [20, 0] as const,
  [30, 0] as const,
  [3, name] as const,
  ...entities,
  [0, "ENDBLK"] as const,
  [8, "0"] as const,
];

const unitLine: (readonly [number, string | number])[] = [
  [0, "LINE"],
  [8, "0"],
  [10, 0],
  [20, 0],
  [30, 0],
  [11, 1],
  [21, 0],
  [31, 0],
];

const insert = (name: string, x: number, [sx, sy, rotation]: readonly [number, number, number]) =>
  [
    [0, "INSERT"],
    [8, "0"],
    [2, name],
    [10, x],
    [20, 0],
    [30, 0],
    [41, sx],
    [42, sy],
    [50, rotation],
  ] as const;

const drawing = (units: number, entities: (readonly [number, string | number])[]): string =>
  dxf(
    ...header(units),
    [0, "SECTION"],
    [2, "BLOCKS"],
    ...block("B1", ...unitLine),
    ...block("LOOP", ...insert("LOOP", 0, [1, 1, 0])),
    [0, "ENDSEC"],
    [0, "SECTION"],
    [2, "ENTITIES"],
    ...entities,
    [0, "ENDSEC"],
    [0, "EOF"],
  );

const read = (text: string) => {
  const result = readDxf(text);
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
};

const close = (actual: unknown, x: number, y: number): void => {
  const p = actual as { x: number; y: number };
  expect(p.x).toBeCloseTo(x, 6);
  expect(p.y).toBeCloseTo(y, 6);
};

describe("DXF reader", () => {
  it("explodes inserts with rotation, scale, mirror and the drawing's units", () => {
    const value = read(
      drawing(6, [...insert("B1", 5, [2, 2, 90]), ...insert("B1", 0, [-1, 1, 0])]),
    );
    expect(value.unitScale).toBe(1000);
    const [turned, mirrored] = value.bodies;
    close(turned?.props["start"], 5000, 0);
    close(turned?.props["end"], 5000, 2000);
    close(mirrored?.props["end"], -1000, 0);
  });

  it("stops at the block depth limit and counts what it skipped", () => {
    const value = read(
      drawing(4, [
        ...insert("LOOP", 0, [1, 1, 0]),
        ...insert("MISSING", 0, [1, 1, 0]),
        ...insert("B1", 0, [1, 3, 0]),
        [0, "SPLINE"],
        [8, "0"],
      ]),
    );
    expect(value.bodies).toHaveLength(0);
    expect(value.skipped).toEqual({ INSERT: 3, SPLINE: 1 });
  });

  it("turns bulges into chords and MTEXT formatting into plain text", () => {
    const value = read(
      drawing(4, [
        [0, "LWPOLYLINE"],
        [8, "0"],
        [90, 2],
        [70, 0],
        [10, 0],
        [20, 0],
        [42, 1],
        [10, 2],
        [20, 0],
        [0, "MTEXT"],
        [8, "0"],
        [10, 1],
        [20, 1],
        [30, 0],
        [40, 2.5],
        [1, "{\\fArial|b0;Sala\\PCozinha}"],
      ]),
    );
    const [poly, text] = value.bodies;
    const points = poly?.props["points"] as unknown[];
    expect(points).toHaveLength(9);
    close(points[4], 1, -1);
    expect(text?.props).toMatchObject({ text: "Sala Cozinha", height: 2.5 });
  });

  it("reads a header-only drawing with unknown units as empty millimetres", () => {
    const value = read(dxf(...header(99), [0, "EOF"]));
    expect(value).toMatchObject({ bodies: [], layers: [], unitScale: 1, truncated: false });
  });

  it("decodes UTF-8 and falls back to the Windows code page", () => {
    expect(decodeDxf(new TextEncoder().encode("Cozinha à"))).toBe("Cozinha à");
    expect(decodeDxf(Uint8Array.from([0x53, 0xe1, 0x6c, 0x61]))).toBe("Sála");
  });
});
