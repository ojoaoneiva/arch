// M0-B7 acceptance: the approved layout renders in pt-BR and its navigation works.
import { expect, test } from "@playwright/test";
import { launchApp, saveScreenshot, type RunningApp } from "./app.ts";

let running: RunningApp;
const errors: string[] = [];
test.beforeAll(async () => {
  running = await launchApp();
  running.page.on("pageerror", (error) => errors.push(error.message));
  running.page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
});
test.afterAll(async () => {
  await running.quit();
});

test("shows every region of the editor in Portuguese", async () => {
  const page = running.page;
  await expect(page.getByRole("navigation", { name: "Ferramentas" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Planta · Térreo" })).toBeVisible();
  await expect(page.getByRole("main", { name: "Área de trabalho" })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Modificar" })).toBeVisible();
  await expect(page.getByText("Nada selecionado", { exact: false })).toBeVisible();
  await expect(page.getByText("Projeto sem título", { exact: false })).toBeVisible();
  await saveScreenshot(page, "layout.png");
});

test("switches the side panel and activates tools by click and shortcut", async () => {
  const page = running.page;
  await page.getByRole("radio", { name: "Navegador" }).click();
  await expect(page.getByRole("button", { name: "Nova vista" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Camadas" })).toBeVisible();
  await page.getByRole("button", { name: "Parede" }).click();
  await expect(page.getByRole("button", { name: "Parede" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.locator("body").press("Escape");
  await expect(page.getByRole("button", { name: "Parede" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.keyboard.type("LI");
  await expect(page.getByRole("button", { name: "Linha", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Orto" }).click();
  await expect(page.getByRole("button", { name: "Orto" })).toHaveAttribute("aria-pressed", "true");
});

test("opens a ▾ menu and activates the chosen variant", async () => {
  const page = running.page;
  await page.getByRole("button", { name: "Estrutura" }).click();
  const menu = page.getByRole("menu", { name: "Estrutura" });
  await expect(menu.getByRole("menuitem")).toHaveCount(6);
  await saveScreenshot(page, "toolbar-menu.png");
  await menu.getByRole("menuitem", { name: "Viga" }).click();
  await expect(menu).toBeHidden();
  await expect(page.getByRole("button", { name: "Estrutura" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Formas" }).click();
  await page.locator("body").press("Escape");
  await expect(page.getByRole("menu", { name: "Formas" })).toBeHidden();
});

test("loads every toolbar icon from the bundle", async () => {
  const broken = await running.page
    .locator(".app-toolbar img, .app-modify-column img, .app-title-bar img")
    .evaluateAll(
      (images) =>
        images.filter((image) => !(image instanceof HTMLImageElement) || image.naturalWidth === 0)
          .length,
    );
  expect(broken).toBe(0);
});

test("reaches the end of the toolbar in a narrow window and opens a schedule", async () => {
  const page = running.page;
  await running.app.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0]?.setContentSize(1024, 700);
  });
  await page.getByRole("button", { name: "Tabelas" }).click();
  const menu = page.getByRole("menu", { name: "Tabelas" });
  await expect(menu.getByRole("menuitem", { name: "Quantitativos" })).toBeInViewport();
  await menu.getByRole("menuitem", { name: "Quantitativos" }).click();
  // A schedule opens in its dialog (M5.3); Esc closes it.
  const dialog = page.getByRole("dialog", { name: "Quantitativos" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Exportar XLSX" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("raised no errors in the page", () => {
  expect(errors).toEqual([]);
});
