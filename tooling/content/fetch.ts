/**
 * Downloads for the content pipeline (M8, ADR-062). Only the pipeline touches the network,
 * on the developer's machine; the app ships the results and never downloads (rule 10).
 *
 * - curl does the transfer: it checks TLS certificates even where Node's check is switched
 *   off by the environment.
 * - Files land in `.cache/content/` (not committed) and are reused on the next run.
 * - Poly Haven's MD5 is checked; the SHA-256 of every file goes to `lock.json` (committed),
 *   and a later run that gets other bytes for the same URL stops (the source changed).
 * - Requests carry a generic User-Agent and nothing about the user or the project.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
export const CACHE = join(process.cwd(), ".cache", "content");
const LOCK = join(process.cwd(), "tooling", "content", "lock.json");
const AGENT = "asset-check";

export interface LockEntry {
  readonly url: string;
  readonly bytes: number;
  readonly sha256: string;
}

type Lock = Record<string, LockEntry>;

let lock: Lock | undefined;
const lockOf = (): Lock => {
  lock ??= existsSync(LOCK) ? (JSON.parse(readFileSync(LOCK, "utf8")) as Lock) : {};
  return lock;
};

/**
 * Writes the lock file, sorted so its diff shows only what changed, merged with what another
 * step wrote meanwhile (steps may run side by side).
 */
export const saveLock = (): void => {
  const onDisk = existsSync(LOCK) ? (JSON.parse(readFileSync(LOCK, "utf8")) as Lock) : {};
  const merged = { ...onDisk, ...lockOf() };
  const sorted = Object.fromEntries(Object.entries(merged).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(LOCK, `${JSON.stringify(sorted, null, 2)}\n`);
};

const digest = (bytes: Uint8Array, kind: "md5" | "sha256"): string =>
  createHash(kind).update(bytes).digest("hex");

const download = async (url: string, cacheName: string): Promise<Uint8Array> => {
  const path = join(CACHE, cacheName);
  if (!existsSync(path)) {
    mkdirSync(dirname(path), { recursive: true });
    const partial = `${path}.part`;
    await run("curl", ["-sSfL", "--retry", "3", "-A", AGENT, "-o", partial, url], {
      maxBuffer: 1024 * 1024,
    });
    renameSync(partial, path);
  }
  return new Uint8Array(readFileSync(path));
};

/** The cached copy of a URL's file (downloaded first when missing), checked as described. */
export const fetchFile = async (
  url: string,
  cacheName: string,
  md5?: string,
): Promise<Uint8Array> => {
  const bytes = await download(url, cacheName);
  if (md5 !== undefined && digest(bytes, "md5") !== md5)
    throw new Error(`MD5 mismatch for ${cacheName}: delete it from the cache and fetch again`);
  const sha256 = digest(bytes, "sha256");
  const known = lockOf()[cacheName];
  if (known !== undefined && known.sha256 !== sha256)
    throw new Error(`${cacheName} changed at its source since it was locked`);
  lockOf()[cacheName] = { url, bytes: bytes.length, sha256 };
  return bytes;
};

/** A JSON document from a source's API, cached but not locked (counters in it change). */
export const fetchJson = async <T>(url: string, cacheName: string): Promise<T> => {
  const bytes = await download(url, cacheName);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
};

/** Runs `job` over `items`, at most `width` at a time. */
export const inBatches = async <T, R>(
  items: readonly T[],
  width: number,
  job: (item: T) => Promise<R>,
): Promise<R[]> => {
  const out: R[] = new Array<R>(items.length);
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const index = next;
      next += 1;
      out[index] = await job(items[index] as T);
    }
  };
  await Promise.all(Array.from({ length: Math.min(width, items.length) }, worker));
  return out;
};
