import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { fromBase64, toBase64 } from "./base64.ts";
import { decodeMesh, encodeMesh, MESH_LIMITS, type MeshGroup } from "./mesh-asset.ts";
import { object3dSchema } from "../bim/object3d.ts";
import { uid } from "../testing/support.ts";

const triangle: MeshGroup = {
  color: [10, 20, 30],
  positions: [0, 0, 0, 1000, 0, 0, 0, 500, 250],
  indices: [0, 1, 2],
};

const bytesOf = (data: string): Uint8Array => fromBase64(data) ?? new Uint8Array();

describe("mesh assets", () => {
  it("round-trips base64 for every length", async () => {
    await fc.assert(
      fc.property(fc.uint8Array({ maxLength: 64 }), (bytes) => {
        expect(fromBase64(toBase64(bytes))).toEqual(bytes);
      }),
    );
    expect(toBase64(new Uint8Array([104, 105]))).toBe("aGk=");
    expect(fromBase64("a$==")).toBeUndefined();
    expect(fromBase64("abc")).toBeUndefined();
  });

  it("encodes groups and decodes them back", () => {
    const decoded = decodeMesh(encodeMesh([triangle, { ...triangle, color: [255, 0, 0] }]));
    expect(decoded).toHaveLength(2);
    expect(decoded?.[0]).toEqual(triangle);
    expect(decodeMesh(encodeMesh([]))).toEqual([]);
  });

  it("refuses hostile data: bad magic, counts past the end, bad indices, junk after", () => {
    const good = bytesOf(encodeMesh([triangle]));
    const patched = (at: number, value: number): string => {
      const copy = good.slice();
      new DataView(copy.buffer).setUint32(at, value, true);
      return toBase64(copy);
    };
    expect(decodeMesh(toBase64(new Uint8Array([1, 2, 3, 4, 0, 0, 0, 0])))).toBeUndefined();
    expect(decodeMesh(patched(4, MESH_LIMITS.groups + 1))).toBeUndefined();
    expect(decodeMesh(patched(4, 2))).toBeUndefined();
    expect(decodeMesh(patched(12, 0xffffffff))).toBeUndefined();
    expect(decodeMesh(patched(16, 4))).toBeUndefined();
    expect(decodeMesh(patched(good.length - 4, 7))).toBeUndefined();
    expect(decodeMesh(toBase64(new Uint8Array([...good, 0])))).toBeUndefined();
    const nan = good.slice();
    new DataView(nan.buffer).setFloat32(20, Number.NaN, true);
    expect(decodeMesh(toBase64(nan))).toBeUndefined();
    expect(decodeMesh("not base64!")).toBeUndefined();
    expect(decodeMesh("")).toBeUndefined();
  });

  it("validates imported objects", () => {
    const props = {
      name: "Cadeira",
      assetId: uid(3),
      position: { x: 0, y: 0 },
      rotation: 0,
      mirrored: false,
      elevation: 0,
      outline: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ],
      height: 900,
    };
    expect(object3dSchema.safeParse(props).success).toBe(true);
    expect(object3dSchema.safeParse({ ...props, outline: [] }).success).toBe(false);
  });
});
