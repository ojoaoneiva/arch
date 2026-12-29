// M10 acceptance, block 2: one style from the screen to the sheet and the PDF, and the maquette.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { launchApp, saveScreenshot, stubDialogs, type RunningApp } from "./app.ts";

// Runners without a GPU draw the building in software: seconds per frame, not milliseconds.
test.describe.configure({ timeout: 180_000 });

let running: RunningApp;
let file: string;
test.beforeAll(async () => {
  running = await launchApp();
  file = join(running.dir, "estilos.pdf");
  await stubDialogs(running.app, file);
});
test.afterAll(async () => {
  await running.quit();
});

const openFromMenu = async (page: Page, name: string): Promise<void> => {
  await page.getByRole("button", { name: "Arquivo" }).click();
  await page.getByRole("menuitem", { name }).click();
  await page.getByRole("radio", { name: "Navegador" }).click();
};
const styleField = (page: Page): Locator =>
  page.locator("select").filter({ has: page.locator('option[value="brutalist"]') });

/** Exports every sheet and returns the file's bytes as text. */
const exportSheets = async (page: Page): Promise<string> => {
  await page.getByRole("button", { name: "Arquivo" }).click();
  await page.getByRole("menuitem", { name: "Exportar", exact: true }).click();
  await page.getByRole("menuitem", { name: "Exportar pranchas (PDF)…" }).click();
  await expect(page.getByText("Arquivo exportado.")).toBeVisible({ timeout: 60_000 });
  // The notice goes away by itself: the next export must not read the last one's.
  await expect(page.getByText("Arquivo exportado.")).toBeHidden({ timeout: 30_000 });
  return readFileSync(file).toString("latin1");
};

test("draws a Brutalista section in perspective and prints its tones", async () => {
  const { page } = running;
  await openFromMenu(page, "Projeto modelo");
  const picture = /\/Subtype\s*\/Image/;
  expect(await exportSheets(page)).not.toMatch(picture);
  await page.getByText("Corte A", { exact: true }).first().click();
  await page.getByRole("radio", { name: "Propriedades" }).click();
  const vanish = page.getByRole("button", { name: "Ponto de fuga" });
  await expect(vanish).toBeHidden();
  await styleField(page).selectOption("brutalist");
  await expect(vanish).toBeVisible();
  await page.waitForTimeout(500);
  await saveScreenshot(page, "style-brutalist-section.png");

  await page.getByRole("radio", { name: "Navegador" }).click();
  await page.getByText("Cortes e fachadas").first().click();
  await expect(page.getByRole("tab", { name: /Cortes e fachadas/ })).toBeVisible();
  await page.waitForTimeout(1000);
  await saveScreenshot(page, "style-brutalist-sheet.png");
  // The lines stay vectors; only the tones under them are a picture.
  expect(await exportSheets(page)).toMatch(picture);
});

test("stands the paper maquette on its board", async () => {
  const { page } = running;
  // The demonstration replaces the edited project: the app asks before losing the change.
  await page.keyboard.press("Control+z");
  await openFromMenu(page, "Cena de demonstração · maquete");
  await page.getByText("Maquete de papel", { exact: true }).first().click();
  const canvas = page.getByRole("img", { name: "Vista 3D" });
  await expect(canvas).not.toHaveAttribute("data-solids", "0");
  await expect(page.getByRole("button", { name: "Câmera de maquete" })).toBeVisible();
  await page.waitForTimeout(3000);
  await saveScreenshot(page, "style-maquette.png");
});
