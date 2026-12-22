/** Launches the built app with a throwaway profile so tests never touch real user data. */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { _electron as electron, type ElectronApplication, type Page } from "@playwright/test";

export interface RunningApp {
  readonly app: ElectronApplication;
  readonly page: Page;
  readonly dir: string;
  readonly quit: () => Promise<void>;
}

export const launchApp = async (): Promise<RunningApp> => {
  const dir = mkdtempSync(join(tmpdir(), "grafita-e2e-"));
  const app = await electron.launch({
    args: [
      join(import.meta.dirname, "../out/main/index.js"),
      `--user-data-dir=${join(dir, "profile")}`,
    ],
  });
  const page = await app.firstWindow();
  await page.waitForSelector("html[data-ready='true']");
  return {
    app,
    page,
    dir,
    quit: async () => {
      await app.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
};

/** Replaces the system dialogs inside the main process (tests only; production code untouched). */
export const stubDialogs = async (app: ElectronApplication, file: string): Promise<void> => {
  await app.evaluate(({ dialog }, path) => {
    Object.assign(dialog, {
      showSaveDialog: () => Promise.resolve({ canceled: false, filePath: path }),
      showOpenDialog: () => Promise.resolve({ canceled: false, filePaths: [path] }),
    });
  }, file);
};

/**
 * Screenshots are for local review. Under the Linux CI virtual display (xvfb) Electron cannot
 * capture the page (Page.captureScreenshot fails), so they are skipped there.
 */
export const canScreenshot = !(process.platform === "linux" && process.env["CI"] !== undefined);

export const saveScreenshot = async (page: Page, name: string): Promise<void> => {
  if (canScreenshot)
    await page.screenshot({ path: join(import.meta.dirname, "../test-results", name) });
};
