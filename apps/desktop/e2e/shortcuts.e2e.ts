// M5C.2: the Ctrl shortcuts reach the project after a Properties edit, and Ctrl+C/V copy.
import { expect, test } from "@playwright/test";
import { launchApp } from "./app.ts";

test("undoes a Properties edit with Ctrl+Z and pastes a copy with Ctrl+C, Ctrl+V", async () => {
  const running = await launchApp();
  const page = running.page;
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.getByRole("button", { name: "Arquivo" }).click();
  await page.getByRole("menuitem", { name: "Projeto modelo" }).click();
  // The vertical partition wall of the model project.
  await page.mouse.click(395, 470);
  const height = page.getByLabel("Altura").first();
  await expect(height).toHaveValue("2800");
  await height.fill("3000");
  await height.press("Enter");
  await expect(page.getByLabel("Altura").first()).toHaveValue("3000");
  await page.keyboard.press("Control+z");
  await expect(page.getByLabel("Altura").first()).toHaveValue("2800");
  await page.keyboard.press("Control+y");
  await expect(page.getByLabel("Altura").first()).toHaveValue("3000");
  await page.mouse.move(395, 470);
  await page.keyboard.press("Control+c");
  await page.mouse.move(395, 520);
  await page.keyboard.press("Control+v");
  await expect(page.getByText("elementos selecionados", { exact: false })).toBeVisible();
  await running.quit();
});
