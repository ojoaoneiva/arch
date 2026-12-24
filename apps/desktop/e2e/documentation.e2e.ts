// M3 acceptance: a technical plan on a sheet, printed as a vector PDF.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { launchApp, saveScreenshot, stubDialogs, type RunningApp } from "./app.ts";

let running: RunningApp;
let file: string;
test.beforeAll(async () => {
  running = await launchApp();
  file = join(running.dir, "pranchas.pdf");
  await stubDialogs(running.app, file);
});
test.afterAll(async () => {
  await running.quit();
});

const plan = (page: Page): Locator => page.getByRole("img", { name: "Planta do pavimento" });
const keys = async (page: Page, sequence: string): Promise<void> => {
  for (const key of sequence) await page.keyboard.press(key);
};

test("draws an electrical plan, lays it on a sheet and exports the set", async () => {
  const page = running.page;
  await keys(page, "wa");
  await plan(page).click({ position: { x: 200, y: 200 } });
  await plan(page).click({ position: { x: 600, y: 200 } });
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await keys(page, "tm");
  await expect(page.getByText("Clique para colocar o ponto.", { exact: false })).toBeVisible();
  await plan(page).click({ position: { x: 400, y: 205 } });
  await page.keyboard.press("Escape");

  await page.getByRole("radio", { name: "Navegador" }).click();
  await page.getByRole("button", { name: "Nova vista" }).click();
  await page.getByRole("menuitem", { name: "Planta elétrica" }).click();
  await expect(page.getByRole("tab", { name: "Planta elétrica · Térreo" })).toBeVisible();
  await page.getByRole("button", { name: "Nova prancha" }).click();
  await expect(page.getByRole("tab", { name: "E01 · Planta elétrica · Térreo" })).toBeVisible();
  // The sheet opens framed whole: about 0.6 mm of paper per pixel instead of 10 mm of plan.
  await expect
    .poll(async () => Number(await plan(page).getAttribute("data-mm-per-pixel")))
    .toBeLessThan(2);
  await page.waitForTimeout(200);
  await saveScreenshot(page, "sheet.png");

  await page.getByRole("button", { name: "Arquivo" }).click();
  await page.getByRole("menuitem", { name: "Exportar", exact: true }).click();
  await page.getByRole("menuitem", { name: "Exportar pranchas (PDF)…" }).click();
  await expect(page.getByText("Arquivo exportado.")).toBeVisible();
  const pdf = readFileSync(file);
  expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  expect(pdf.length).toBeGreaterThan(2000);
});
