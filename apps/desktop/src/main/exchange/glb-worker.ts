/**
 * Worker thread of the GLB reader (M8, ADR-063, SEC-21): checks one glTF binary and works out
 * its footprint, then is terminated. The file stays off the main thread; console output is
 * silenced so nothing from a file reaches a log (SEC-06). The reply is validated by the caller.
 */
import { parentPort } from "node:worker_threads";
import { readGlb } from "@grafita/interop/glb-read";

const silent = (): void => undefined;
Object.assign(console, { log: silent, info: silent, warn: silent, error: silent, debug: silent });

parentPort?.once("message", (bytes: Uint8Array) => {
  const read = readGlb(bytes);
  parentPort?.postMessage(
    read.ok ? { ok: true, value: read.value } : { ok: false, error: read.error },
  );
});
