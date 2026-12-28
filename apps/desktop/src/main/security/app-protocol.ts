/**
 * The renderer is served from `app://grafita/` instead of `file://` (SEC-12, SEC-18): only files
 * inside the bundled renderer folder can be loaded, with the CSP attached to every response.
 */
import { extname, normalize, resolve, sep } from "node:path";
import { err, ok, type Result } from "@grafita/core";

export const APP_SCHEME = "app";
export const APP_HOST = "grafita";
export const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;
export const APP_ENTRY = `${APP_ORIGIN}/index.html`;

export type AssetError = { readonly code: "foreign-host" | "outside-root" | "bad-url" };

/** Maps an `app://grafita/...` URL to a file under `root`, refusing traversal and other hosts. */
export const resolveAppAsset = (root: string, requestUrl: string): Result<string, AssetError> => {
  let url: URL;
  try {
    url = new URL(requestUrl);
  } catch {
    return err({ code: "bad-url" });
  }
  if (url.protocol !== `${APP_SCHEME}:` || url.host !== APP_HOST) {
    return err({ code: "foreign-host" });
  }
  let pathname: string;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return err({ code: "bad-url" });
  }
  const base = resolve(root);
  const file = resolve(base, normalize(`.${pathname === "/" ? "/index.html" : pathname}`));
  if (!file.startsWith(base + sep)) return err({ code: "outside-root" });
  return ok(file);
};

const MIME: Readonly<Record<string, string>> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".glb": "model/gltf-binary",
  ".exr": "image/x-exr",
  ".woff2": "font/woff2",
  ".json": "application/json",
};

export const mimeType = (file: string): string =>
  MIME[extname(file).toLowerCase()] ?? "application/octet-stream";
