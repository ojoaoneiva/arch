// M0-B8 acceptance (walking skeleton): draw -> undo/redo -> select -> move -> save -> new -> open.
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { launchApp, saveScreenshot, stubDialogs, type RunningApp } from "./app.ts";

let running: RunningApp;
test.beforeAll(async () => {
  running = await launchApp();
  await stubDialogs(running.app, join(running.dir, "casa.grafita"));
});
test.afterAll(async () => {
  await running.quit();
});

const plan = (page: Page): Locator => page.getByRole("img", { name: "Planta do pavimento" });
const fileMenu = async (page: Page, item: string): Promise<void> => {
  await page.getByRole("button", { name: "Arquivo" }).click();
  await page.getByRole("menuitem", { name: item }).click();
};

test("draws a line with the LI shortcut, then undoes and redoes it", async () => {
  const page = running.page;
  await expect(plan(page)).toHaveAttribute("data-elements", "0");
  await page.keyboard.press("l");
  await page.keyboard.press("i");
  await expect(page.getByText("Clique no ponto inicial da linha.")).toBeVisible();
  await plan(page).click({ position: { x: 200, y: 200 } });
  await plan(page).click({ position: { x: 420, y: 200 } });
  await plan(page).hover({ position: { x: 420, y: 330 } });
  await expect(plan(page)).toHaveAttribute("data-elements", "1");
  await saveScreenshot(page, "editor.png");
  // Esc ends the chain and returns to Selecionar (M5B).
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+z");
  await expect(plan(page)).toHaveAttribute("data-elements", "0");
  await page.keyboard.press("Control+y");
  await expect(plan(page)).toHaveAttribute("data-elements", "1");
});

test("selects the line and moves it as one undo step", async () => {
  const page = running.page;
  await plan(page).click({ position: { x: 300, y: 201 } });
  await expect(plan(page)).toHaveAttribute("data-selected", "1");
  await page.getByRole("button", { name: "Mover" }).click();
  await plan(page).click({ position: { x: 300, y: 200 } });
  await plan(page).click({ position: { x: 300, y: 320 } });
  // Moved: Selecionar comes back by itself (M5B).
  await expect(page.getByRole("button", { name: "Selecionar" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  // The moved line is no longer under the old point (the click opens a window; Esc drops it).
  await plan(page).click({ position: { x: 300, y: 201 } });
  await expect(plan(page)).toHaveAttribute("data-selected", "0");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+z");
  await plan(page).click({ position: { x: 300, y: 201 } });
  await expect(plan(page)).toHaveAttribute("data-selected", "1");
});

test("saves, starts a new project and reopens the saved one", async () => {
  const page = running.page;
  await page.keyboard.press("Control+s");
  await expect(page.getByRole("heading", { name: /casa\.grafita/ })).toBeVisible();
  await fileMenu(page, "Novo");
  await expect(plan(page)).toHaveAttribute("data-elements", "0");
  await fileMenu(page, "Abrir…");
  await expect(plan(page)).toHaveAttribute("data-elements", "1");
  await expect(page.getByRole("button", { name: "Desfazer" })).toBeDisabled();
});
