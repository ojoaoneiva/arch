/**
 * The author's plant images (M9), read from `tooling/content/inputs/<plant>/`: leaf scans cut
 * out of their background (scan-key.ts) and bark or other tiling textures as they are.
 *
 * Cutting a scan out takes seconds, so each result is kept in `.cache/content/keyed/` as raw
 * RGBA, named by the source's size and time and by `KEY_VERSION` (raise it when scan-key.ts
 * changes): the same files on every run, and only the changed scans cut again.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { decodeImage, type Pixels } from "../codecs.ts";
import { CACHE } from "../fetch.ts";
import { keyScan } from "./scan-key.ts";

const KEY_VERSION = 1;
const INPUTS = join(process.cwd(), "tooling", "content", "inputs");

const source = (plant: string, file: string): string => join(INPUTS, plant, file);

/** A tiling texture (bark, a hedge's surface) as it is. */
export const texture = async (plant: string, file: string): Promise<Pixels> =>
  decodeImage(new Uint8Array(readFileSync(source(plant, file))));

const cachePath = (plant: string, file: string): string => {
  const { size, mtimeMs } = statSync(source(plant, file));
  const name = `${plant}-${file}-${String(size)}-${String(Math.round(mtimeMs))}-v${String(KEY_VERSION)}.rgba`;
  return join(CACHE, "keyed", name);
};

const readRaw = (path: string): Pixels => {
  const bytes = readFileSync(path);
  const [width, height] = [bytes.readUInt32LE(0), bytes.readUInt32LE(4)];
  return {
    width,
    height,
    data: new Uint8ClampedArray(bytes.buffer, bytes.byteOffset + 8, width * height * 4),
  };
};

const writeRaw = (path: string, p: Pixels): void => {
  const head = Buffer.alloc(8);
  head.writeUInt32LE(p.width, 0);
  head.writeUInt32LE(p.height, 4);
  mkdirSync(join(CACHE, "keyed"), { recursive: true });
  writeFileSync(
    path,
    Buffer.concat([head, Buffer.from(p.data.buffer, p.data.byteOffset, p.data.byteLength)]),
  );
};

/**
 * A leaf scan cut out of its white background. A file named `leaf-*`, `bract*`, `petiole*` or
 * `prop-root*` is one solid piece (scan-key.ts fills every hole inside it).
 */
export const leafScan = async (plant: string, file: string): Promise<Pixels> => {
  const cached = cachePath(plant, file);
  if (existsSync(cached)) return readRaw(cached);
  const keyed = keyScan(await texture(plant, file), /^(leaf-|bract|petiole|prop-root)/.test(file));
  writeRaw(cached, keyed);
  return keyed;
};

/** Several leaf scans of one plant, in order. */
export const leafScans = async (plant: string, files: readonly string[]): Promise<Pixels[]> => {
  const out: Pixels[] = [];
  for (const f of files) out.push(await leafScan(plant, f));
  return out;
};
