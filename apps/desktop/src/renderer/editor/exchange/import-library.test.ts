import {
  createModel,
  fromBase64,
  GLB_MIME,
  PROJECT_MAX_MATERIALS,
  toBase64,
  type Project,
  type ProjectId,
} from "@grafita/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { averageColour, base64Of, importMaterial, placeGlb } from "./import-library.ts";

const project: Project = { id: "00000000-0000-4000-8000-000000000001" as ProjectId, name: "Casa" };
const outline = [
  { x: -400, y: -300 },
  { x: 400, y: -300 },
  { x: 0, y: 300 },
];
const level = "00000000-0000-4000-8000-000000000002" as never;

describe("imports into the library (M8)", () => {
  it("encodes large files as the core decodes them", () => {
    const bytes = Uint8Array.from({ length: 70_001 }, (_, i) => (i * 31) % 256);
    expect(fromBase64(base64Of(bytes))).toEqual(bytes);
    const small = new Uint8Array([1, 2, 3, 4, 5]);
    expect(base64Of(small)).toBe(toBase64(small));
  });

  it("refuses a reply that is not a model import", () => {
    expect(placeGlb(level, { data: "nope", outline, height: 900 }, "x")).toBeUndefined();
    expect(
      placeGlb(level, { data: new Uint8Array(4), outline: [], height: 900 }, "x"),
    ).toBeUndefined();
    expect(placeGlb(level, undefined, "x")).toBeUndefined();
  });

  it("keeps a glTF binary as an asset of its own type", () => {
    const command = placeGlb(level, { data: new Uint8Array([1, 2, 3]), outline, height: 900 }, "x");
    expect(command?.type).toBe("transaction:import-model");
  });

  it("adds a picture as a material, up to the project's limit", () => {
    const file = { mime: "image/png", data: "iVBORw0KGgo=" } as const;
    const look = { name: "Tijolo", average: [0.5, 0.4, 0.3] } as const;
    const model = createModel(project);
    const made = importMaterial(model, file, look);
    expect(made?.id).toMatch(/^asset:[0-9a-f-]{36}$/);
    const material = {
      ...look,
      color: "c" as never,
      size: [1, 1] as const,
      roughness: 0.5,
      metalness: 0,
    };
    const full = createModel({
      ...project,
      materials: Array.from({ length: PROJECT_MAX_MATERIALS }, () => material),
    });
    expect(importMaterial(full, file, look)).toBeUndefined();
    expect(GLB_MIME).toBe("model/gltf-binary");
  });

  describe("a picture's average colour", () => {
    afterEach(() => {
      vi.unstubAllGlobals();
    });
    const stub = (context: unknown): void => {
      vi.stubGlobal("createImageBitmap", () => Promise.resolve({ close: vi.fn() }));
      vi.stubGlobal(
        "OffscreenCanvas",
        class {
          getContext(): unknown {
            return context;
          }
        },
      );
    };
    const png = { mime: "image/png" as const, data: "iVBORw0KGgo=" };

    it("averages the 8 × 8 reduction", async () => {
      // Half the pixels pure red, half pure blue: the average is half of each.
      const data = Uint8ClampedArray.from(
        { length: 256 },
        (_, i) => [i < 128 ? 255 : 0, 0, i < 128 ? 0 : 255, 255][i % 4] ?? 0,
      );
      stub({ drawImage: vi.fn(), getImageData: () => ({ data }) });
      const [r, g, b] = await averageColour(png);
      expect(r).toBeCloseTo(0.5);
      expect(g).toBe(0);
      expect(b).toBeCloseTo(0.5);
    });

    it("falls back to grey without a 2D context", async () => {
      stub(null);
      expect(await averageColour(png)).toEqual([0.5, 0.5, 0.5]);
    });
  });
});
