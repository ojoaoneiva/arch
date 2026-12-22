/**
 * The author's real DXF files (doc 13, "Corpus"): local only, never in CI or git. Runs only
 * through `pnpm verify:corpus`. Prints counts and times per file
 * index — never names, paths or content (SEC-06).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { decodeDxf, readDxf } from "./dxf-read.ts";
import { writeDxf, type DxfItem, type DxfShape } from "./dxf-write.ts";
import type { ImportedBody } from "./dxf-types.ts";

/** pnpm names the running script: the corpus runs only under `pnpm verify:corpus`. */
const enabled = process.env["npm_lifecycle_event"] === "verify:corpus";
const root = process.env["GRAFITA_CORPUS"] ?? resolve(import.meta.dirname, "../../../../corpus");
const folder = join(root, "dxf");

const files = (): string[] => {
  try {
    return readdirSync(folder)
      .filter((name) => name.toLowerCase().endsWith(".dxf"))
      .map((name) => join(folder, name));
  } catch {
    return [];
  }
};

type Props = Readonly<Record<string, unknown>>;
type Pt = { readonly x: number; readonly y: number };

/** The body as the writer's neutral shape, to write the imported drawing back out. */
const shapeOf = ({ kind, props }: ImportedBody): DxfShape | undefined => {
  const p = props as Props;
  switch (kind) {
    case "detail-line":
      return { kind: "line", a: p["start"] as Pt, b: p["end"] as Pt };
    case "polyline":
      return { kind: "polyline", points: p["points"] as Pt[], closed: p["closed"] === true };
    case "circle":
      return { kind: "circle", center: p["center"] as Pt, radius: p["radius"] as number };
    case "arc":
      return {
        kind: "arc",
        ...(p as { center: Pt; radius: number; startAngle: number; sweep: number }),
      };
    case "text":
      return {
        kind: "text",
        ...(p as { position: Pt; text: string; height: number; rotation: number }),
      };
    default:
      return undefined;
  }
};

const items = (bodies: readonly ImportedBody[]): DxfItem[] =>
  bodies.flatMap((body) => {
    const shape = shapeOf(body);
    return shape === undefined ? [] : [{ shape, layer: body.layer }];
  });

describe.runIf(enabled)("DXF corpus (local)", () => {
  it("finds the corpus folder", () => {
    expect(files().length).toBeGreaterThan(0);
  });

  it.each(files().map((path, index) => [index + 1, path] as const))(
    "reads file %i and writes it back with the same bodies",
    (index, path) => {
      const started = performance.now();
      const read = readDxf(decodeDxf(readFileSync(path)));
      expect(read.ok).toBe(true);
      if (!read.ok) return;
      const readMs = performance.now() - started;
      const again = readDxf(writeDxf(items(read.value.bodies)));
      expect(again.ok && again.value.bodies.length).toBe(read.value.bodies.length);
      const megabytes = (statSync(path).size / 1024 / 1024).toFixed(1);
      console.info(
        `corpus ${String(index)}: ${megabytes} MB, ${String(read.value.bodies.length)} bodies, ` +
          `${String(read.value.layers.length)} layers, read ${readMs.toFixed(0)} ms, ` +
          `skipped ${JSON.stringify(read.value.skipped)}, truncated ${String(read.value.truncated)}`,
      );
    },
  );
});
