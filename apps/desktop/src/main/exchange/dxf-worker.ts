/**
 * Worker thread that parses one DXF (SEC-21): it gets the bytes, answers with the parsed
 * drawing (or undefined) and is then terminated. The parser logs warnings with file content,
 * so console output is silenced here: nothing from the file reaches a log (SEC-06).
 */
import { parentPort } from "node:worker_threads";
import { decodeDxf, readDxf } from "@grafita/interop/dxf-read";

const silent = (): void => undefined;
Object.assign(console, { log: silent, info: silent, warn: silent, error: silent, debug: silent });

parentPort?.once("message", (bytes: Uint8Array) => {
  const read = readDxf(decodeDxf(bytes));
  parentPort?.postMessage(read.ok ? read.value : undefined);
});
