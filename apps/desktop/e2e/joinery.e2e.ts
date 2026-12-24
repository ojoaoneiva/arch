// M4 acceptance: a parametric cabinet from the library, detailed into a joinery sheet and
// exported as PDF; every button of the editor has an accessible name (M4.9).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { launchApp, saveScreenshot, stubDialogs, type RunningApp } from "./app.ts";

let running: RunningApp;
let file: string;
test.beforeAll(async () => {
  running = await launchApp();
  file = join(running.dir, "marcenaria.pdf");
  await stubDialogs(running.app, file);
});
test.afterAll(async () => {
  await running.quit();
});

const plan = (page: Page): Locator => page.getByRole("img", { name: "Planta do pavimento" });

test("places a cabinet, edits it, details it on a sheet and exports the PDF", async () => {
  const page = running.page;
  await page.getByRole("button", { name: "Marcenaria" }).click();
  await page
    .getByRole("menu", { name: "Marcenaria" })
    .getByRole("menuitem", { name: "Armário" })
    .click();
  // The tool opens Properties on what it will place: the preset card is a searchable list.
  await page.getByRole("button", { name: /Balcão de cozinha/ }).click();
  await page.getByRole("option", { name: "Balcão de cozinha" }).click();
  await expect(page.getByText("Clique no canto traseiro esquerdo do móvel.")).toBeVisible();
  await plan(page).click({ position: { x: 500, y: 300 } });
  await plan(page).click({ position: { x: 500, y: 450 } });
  // Placed: Selecionar comes back by itself.
  await expect(page.getByRole("button", { name: "Selecionar" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await plan(page).click({ position: { x: 420, y: 320 } });
  await expect(plan(page)).toHaveAttribute("data-selected", "1");
  const width = page.getByLabel("Largura total");
  await expect(width).toHaveValue("1850");
  await width.fill("2000");
  await width.press("Enter");
  await expect(page.getByLabel("Módulo 1 · largura")).not.toHaveValue("450");

  await page.getByRole("button", { name: "Detalhar marcenaria" }).click();
  await expect(
    page.getByRole("tab", { name: /E01 · Detalhamento · Balcão de cozinha/ }),
  ).toBeVisible();
  await page.waitForTimeout(200);
  await saveScreenshot(page, "joinery-sheet.png");

  await page.getByRole("button", { name: "Arquivo" }).click();
  await page.getByRole("menuitem", { name: "Exportar", exact: true }).click();
  await page.getByRole("menuitem", { name: "Exportar pranchas (PDF)…" }).click();
  await expect(page.getByText("Arquivo exportado.")).toBeVisible();
  const pdf = readFileSync(file);
  expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  expect(pdf.length).toBeGreaterThan(2000);
});

test("names every button for assistive technology", async () => {
  const unnamed = await running.page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .filter((b) => {
        const name = b.getAttribute("aria-label") ?? b.getAttribute("title") ?? b.textContent;
        return name.trim() === "" && b.getAttribute("aria-labelledby") === null;
      })
      .map((b) => b.outerHTML.slice(0, 80)),
  );
  expect(unnamed).toEqual([]);
});
