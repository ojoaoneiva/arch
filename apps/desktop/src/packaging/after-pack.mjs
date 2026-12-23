// Flips the Electron Fuses of the packaged binary (SEC-16) with the config the tests check.
import { join } from "node:path";
import { applyFuses } from "./fuses.ts";

export default async function afterPack(context) {
  const name = context.packager.appInfo.productFilename;
  const ext = { win32: ".exe", darwin: ".app", linux: "" }[context.electronPlatformName] ?? "";
  await applyFuses(join(context.appOutDir, `${name}${ext}`));
}
