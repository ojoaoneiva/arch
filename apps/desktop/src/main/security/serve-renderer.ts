/** Serves the bundled renderer on app:// and attaches the CSP to every response (SEC-12). */
import { readFile } from "node:fs/promises";
import type { Protocol, Session } from "electron";
import { APP_SCHEME, mimeType, resolveAppAsset } from "./app-protocol.ts";

export const serveRenderer = (protocol: Protocol, rendererRoot: string, csp: string): void => {
  protocol.handle(APP_SCHEME, async (request) => {
    const file = resolveAppAsset(rendererRoot, request.url);
    if (!file.ok) return new Response(null, { status: 404 });
    try {
      const body = await readFile(file.value);
      return new Response(body, {
        headers: { "content-type": mimeType(file.value), "content-security-policy": csp },
      });
    } catch {
      return new Response(null, { status: 404 });
    }
  });
};

/** Development only: the Vite dev server's responses get the same policy. */
export const attachCspHeader = (session: Session, csp: string): void => {
  session.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: { ...details.responseHeaders, "Content-Security-Policy": [csp] },
    });
  });
};
