import { resolve, sep } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { FUSE_CONFIG } from "../../packaging/fuses.ts";
import { APP_ORIGIN, mimeType, resolveAppAsset } from "./app-protocol.ts";
import { contentSecurityPolicy } from "./csp.ts";
import { hardenContents, type Preventable } from "./navigation.ts";
import { denyAllPermissions } from "./permissions.ts";
import { secureWebPreferences } from "./web-preferences.ts";
import { FuseV1Options } from "@electron/fuses";

describe("web preferences (SEC-11)", () => {
  it("isolates and sandboxes the renderer without Node.js", () => {
    expect(secureWebPreferences("preload.cjs")).toMatchObject({
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
    });
  });
});

describe("content security policy (SEC-12)", () => {
  it("allows only local scripts and no eval", () => {
    const csp = contentSecurityPolicy();
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toMatch(/unsafe-(eval|inline)/);
  });

  it("opens connect-src only to the dev server in development", () => {
    const csp = contentSecurityPolicy("http://localhost:5173");
    expect(csp).toContain("connect-src 'self' http://localhost:5173 ws://localhost:5173");
    expect(csp).not.toMatch(/unsafe-(eval|inline)/);
  });
});

describe("navigation (SEC-14)", () => {
  it("prevents navigation, redirects, webviews and denies new windows", () => {
    const listeners = new Map<string, (event: Preventable) => void>();
    let openHandler: (() => { action: string }) | undefined;
    hardenContents({
      on: (event: string, listener: (event: Preventable) => void) => listeners.set(event, listener),
      setWindowOpenHandler: (handler) => (openHandler = handler),
    });
    for (const name of ["will-navigate", "will-redirect", "will-attach-webview"]) {
      const event = { preventDefault: vi.fn() };
      listeners.get(name)?.(event);
      expect(event.preventDefault).toHaveBeenCalled();
    }
    expect(openHandler?.()).toEqual({ action: "deny" });
  });
});

describe("permissions (SEC-15)", () => {
  it("denies every request and check", () => {
    const granted: boolean[] = [];
    let check: (() => boolean) | undefined;
    let device: (() => boolean) | undefined;
    denyAllPermissions({
      setPermissionRequestHandler: (h) => {
        h(null, "media", (g) => {
          granted.push(g);
        });
      },
      setPermissionCheckHandler: (h) => (check = h),
      setDevicePermissionHandler: (h) => (device = h),
    });
    expect(granted).toEqual([false]);
    expect(check?.()).toBe(false);
    expect(device?.()).toBe(false);
  });
});

describe("app protocol (SEC-18)", () => {
  const root = "/app/renderer";

  it("maps app URLs inside the renderer folder", () => {
    const file = resolveAppAsset(root, `${APP_ORIGIN}/assets/index.js`);
    expect(
      file.ok && file.value.replaceAll("\\", "/").endsWith("/app/renderer/assets/index.js"),
    ).toBe(true);
    const index = resolveAppAsset(root, `${APP_ORIGIN}/`);
    expect(index.ok && index.value.endsWith("index.html")).toBe(true);
  });

  it.each([
    `${APP_ORIGIN}/../secret.txt`,
    `${APP_ORIGIN}/%2e%2e/%2e%2e/etc/passwd`,
    `${APP_ORIGIN}/..%5c..%5cwindows%5cwin.ini`,
    `${APP_ORIGIN}/assets/%2e%2e%2f%2e%2e%2fsecret`,
  ])("never resolves %s outside the renderer folder", (url) => {
    const file = resolveAppAsset(root, url);
    if (file.ok) expect(file.value.startsWith(resolve(root) + sep)).toBe(true);
  });

  it.each([
    ["app://other/index.html", "foreign-host"],
    ["file:///etc/passwd", "foreign-host"],
    [`${APP_ORIGIN}/%E0%A4%A`, "bad-url"],
    ["not a url", "bad-url"],
  ])("refuses %s", (url, code) => {
    expect(resolveAppAsset(root, url)).toEqual({ ok: false, error: { code } });
  });

  it("serves known types and falls back to binary", () => {
    expect(mimeType("a.JS")).toBe("text/javascript");
    expect(mimeType("a.exe")).toBe("application/octet-stream");
  });
});

describe("fuses (SEC-16)", () => {
  it("disables Node entry points and enforces ASAR integrity", () => {
    expect(FUSE_CONFIG[FuseV1Options.RunAsNode]).toBe(false);
    expect(FUSE_CONFIG[FuseV1Options.EnableNodeOptionsEnvironmentVariable]).toBe(false);
    expect(FUSE_CONFIG[FuseV1Options.EnableNodeCliInspectArguments]).toBe(false);
    expect(FUSE_CONFIG[FuseV1Options.EnableEmbeddedAsarIntegrityValidation]).toBe(true);
    expect(FUSE_CONFIG[FuseV1Options.OnlyLoadAppFromAsar]).toBe(true);
  });
});
