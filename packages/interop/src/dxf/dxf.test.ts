import { describe, expect, it } from "vitest";
import { readDxf } from "./dxf-read.ts";
import { dxfLayerName, writeDxf, type DxfItem } from "./dxf-write.ts";

const items: DxfItem[] = [
  { shape: { kind: "line", a: { x: 0, y: 0 }, b: { x: 1000, y: 0 } }, layer: "Paredes" },
  {
    shape: {
      kind: "polyline",
      points: [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
      ],
      closed: true,
    },
  },
  { shape: { kind: "circle", center: { x: 50, y: 50 }, radius: 25 } },
  { shape: { kind: "arc", center: { x: 0, y: 0 }, radius: 10, startAngle: 0, sweep: Math.PI / 2 } },
  {
    shape: { kind: "text", position: { x: 5, y: 5 }, text: "Sala\u0007", height: 125, rotation: 0 },
    layer: "Textos",
  },
];

describe("DXF", () => {
  it("writes a DXF that reads back with the same geometry and layers", () => {
    const text = writeDxf(items);
    expect(text).toContain("AC1021");
    expect(text).not.toContain("@tarikjabiri");
    const read = readDxf(text);
    if (!read.ok) throw new Error(read.error.code);
    const kinds = read.value.bodies.map((b) => b.kind);
    expect(kinds).toEqual(["detail-line", "polyline", "circle", "arc", "text"]);
    expect(read.value.bodies[0]).toMatchObject({
      layer: "Paredes",
      props: { end: { x: 1000, y: 0 } },
    });
    expect(read.value.bodies[1]?.props).toMatchObject({ closed: true });
    expect(read.value.bodies[3]?.props["sweep"]).toBeCloseTo(Math.PI / 2);
    expect(read.value.bodies[4]?.props).toMatchObject({ text: "Sala", height: 125 });
    expect(read.value.layers).toEqual(expect.arrayContaining(["Paredes", "Textos"]));
    expect(read.value.unitScale).toBe(1);
  });

  it("writes fills as solid grey hatches", () => {
    const text = writeDxf([
      {
        shape: {
          kind: "fill",
          points: [
            { x: 0, y: 0 },
            { x: 100, y: 0 },
            { x: 100, y: 100 },
          ],
          shade: 0.4,
        },
      },
    ]);
    expect(text).toContain("HATCH");
    expect(text).toContain("SOLID");
  });

  it("places centred and right-aligned text by their alignment point", () => {
    const at = { x: 300, y: 40 };
    const text = writeDxf([
      {
        shape: {
          kind: "text",
          position: at,
          text: "1200",
          height: 90,
          rotation: 0,
          align: "center",
        },
      },
      { shape: { kind: "text", position: at, text: "A", height: 90, rotation: 0, align: "right" } },
    ]);
    expect(text).toMatch(/\n\s*72\n\s*1\n/);
    expect(text).toMatch(/\n\s*72\n\s*2\n/);
    expect(readDxf(text).ok).toBe(true);
  });

  it("refuses garbage and oversized input, and cleans layer names", () => {
    expect(readDxf("not a dxf at all")).toMatchObject({ ok: false });
    expect(readDxf("x".repeat(64 * 1024 * 1024 + 1))).toEqual({
      ok: false,
      error: { code: "file-too-large" },
    });
    expect(dxfLayerName("a/b:c")).toBe("a_b_c");
    expect(dxfLayerName("  ")).toBe("0");
  });
});
