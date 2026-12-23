/**
 * The SketchUp adapter (ports SkpReader/SkpWriter, ADR-040): the only module that imports
 * OpenSKP. Main-process workers only: import it from "@grafita/interop/skp-io".
 */
export { readSkp, type SkpReadError } from "./skp-read.ts";
export { writeSkp } from "./skp-write.ts";
