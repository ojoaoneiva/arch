/// <reference lib="dom" />
// SEC-11 to SEC-15 checked against the running app (M0-B6 acceptance).
import { expect, test } from "@playwright/test";
import { launchApp, type RunningApp } from "./app.ts";

let running: RunningApp;
test.beforeAll(async () => {
  running = await launchApp();
});
test.afterAll(async () => {
  await running.quit();
});

test("window uses hardened web preferences", async () => {
  const prefs = await running.app.evaluate(({ BrowserWindow }) => {
    // getLastWebPreferences exists at runtime but is missing from Electron's typings.
    const contents = BrowserWindow.getAllWindows()[0]?.webContents as unknown as
      { getLastWebPreferences: () => Record<string, unknown> } | undefined;
    const p = contents?.getLastWebPreferences();
    return { ci: p?.contextIsolation, sandbox: p?.sandbox, node: p?.nodeIntegration };
  });
  expect(prefs).toEqual({ ci: true, sandbox: true, node: false });
});

test("page has no Node.js and only the grafita API", async () => {
  const seen = await running.page.evaluate(() => {
    const g = globalThis as Record<string, unknown>;
    const api = g["grafita"] as Record<string, Record<string, unknown>>;
    const keys = (name: string): string[] => Object.keys(api[name] ?? {}).sort();
    return {
      require: typeof g["require"],
      process: typeof g["process"],
      api: Object.keys(api).sort(),
      project: keys("project"),
      exchange: keys("exchange"),
      history: keys("history"),
    };
  });
  expect(seen).toEqual({
    require: "undefined",
    process: "undefined",
    api: ["diagnostics", "exchange", "history", "project"],
    project: ["close", "create", "open", "save", "saveAs", "saveCleanCopy"],
    exchange: ["exportFile", "exportSkp", "importDxf", "importImage", "importModel", "importSkp"],
    history: ["createVersion", "listRecoverable", "listVersions", "recover", "restoreVersion"],
  });
});

test("CSP is sent with the page and blocks inline scripts", async () => {
  const header = await running.app.evaluate(async ({ net }) => {
    const response = await net.fetch("app://grafita/index.html");
    return response.headers.get("content-security-policy");
  });
  expect(header).toContain("script-src 'self'");
  expect(header).not.toContain("unsafe-eval");
  const ran = await running.page.evaluate(async () => {
    const script = document.createElement("script");
    script.textContent = "globalThis.inlineRan = true";
    document.body.append(script);
    await new Promise((resolve) => setTimeout(resolve, 50));
    return (globalThis as Record<string, unknown>)["inlineRan"] === true;
  });
  expect(ran).toBe(false);
});

test("new windows and navigation are denied", async () => {
  const before = running.page.url();
  const opened = await running.page.evaluate(() => window.open("https://example.com") === null);
  await running.page.evaluate(() => {
    window.location.href = "https://example.com";
  });
  await running.page.waitForTimeout(300);
  expect(opened).toBe(true);
  expect(running.app.windows()).toHaveLength(1);
  expect(running.page.url()).toBe(before);
});

test("permission requests are denied", async () => {
  const result = await running.page.evaluate(() => Notification.requestPermission());
  expect(result).toBe("denied");
});

test("IPC rejects an invalid snapshot", async () => {
  const reply = await running.page.evaluate(async () => {
    const api = (globalThis as Record<string, unknown>)["grafita"] as {
      project: {
        create: (name: string) => Promise<unknown>;
        save: (s: unknown) => Promise<unknown>;
      };
    };
    await api.project.create("Teste");
    return api.project.save({ version: 1, project: "not an object" });
  });
  expect(reply).toEqual({ ok: false, error: { code: "invalid-request" } });
});
