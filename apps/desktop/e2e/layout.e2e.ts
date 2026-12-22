// M0-B7 acceptance: the approved layout renders in pt-BR and its navigation works.
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { launchApp, type RunningApp } from "./app.ts";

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
  await page.screenshot({ path: join(import.meta.dirname, "../test-results/layout.png") });
});

test("switches the side panel and activates tools by click and shortcut", async () => {
  const page = running.page;
  await page.getByRole("radio", { name: "Navegador" }).click();
  await expect(page.getByText("Plantas")).toBeVisible();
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
  await expect(page.getByRole("button", { name: "Linha" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Orto" }).click();
  await expect(page.getByRole("button", { name: "Orto" })).toHaveAttribute("aria-pressed", "true");
});

test("raised no errors in the page", () => {
  expect(errors).toEqual([]);
});
