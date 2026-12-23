// M2 acceptance: model a simple house and see plan and 3D in step.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { launchApp, saveScreenshot, type RunningApp } from "./app.ts";

let running: RunningApp;
test.beforeAll(async () => {
  running = await launchApp();
});
test.afterAll(async () => {
  await running.quit();
});

const plan = (page: Page): Locator => page.getByRole("img", { name: "Planta do pavimento" });
const view3d = (page: Page): Locator => page.getByRole("img", { name: "Vista 3D" });
const keys = async (page: Page, sequence: string): Promise<void> => {
  for (const key of sequence) await page.keyboard.press(key);
};

test("draws walls and a room, and shows them in 3D", async () => {
  const page = running.page;
  await expect(plan(page)).toHaveAttribute("data-elements", "0");
  await keys(page, "wa");
  await expect(page.getByText("Clique no início da parede.")).toBeVisible();
  for (const [x, y] of [
    [200, 150],
    [500, 150],
    [500, 380],
    [200, 380],
    [200, 150],
  ] as const) {
    await plan(page).click({ position: { x, y } });
  }
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  const walls = Number(await plan(page).getAttribute("data-elements"));
  expect(walls).toBeGreaterThan(4);
  await keys(page, "rm");
  await plan(page).click({ position: { x: 350, y: 260 } });
  // The room adds its fill, name and area to the plan.
  await expect(plan(page)).toHaveAttribute("data-elements", String(walls + 3));
  await page.getByRole("button", { name: "3D", exact: true }).click();
  await expect(view3d(page)).toHaveAttribute("data-solids", "4");
  await page.getByRole("button", { name: "Isométrica" }).click();
  await saveScreenshot(page, "building.png");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+z");
  await expect(view3d(page)).toHaveAttribute("data-solids", "4");
  await page.keyboard.press("Control+z");
  await expect(view3d(page)).toHaveAttribute("data-solids", "3");
});
