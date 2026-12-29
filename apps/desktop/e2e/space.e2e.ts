// M10 acceptance: enter a pavimento tipo in 3D, move, paint and isolate, all through commands.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { launchApp, saveScreenshot, type RunningApp } from "./app.ts";

let running: RunningApp;
test.beforeAll(async () => {
  running = await launchApp();
});
test.afterAll(async () => {
  await running.quit();
});

const view3d = (page: Page): Locator => page.getByRole("img", { name: "Vista 3D" });
const middle = async (page: Page): Promise<{ x: number; y: number }> => {
  const box = await view3d(page).boundingBox();
  if (box === null) throw new Error("no 3D view");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
const undo = (page: Page): Locator => page.getByRole("button", { name: "Desfazer" });

test("edits a pavimento tipo in the 3D view", async () => {
  const { page } = running;
  await page.getByRole("button", { name: "Arquivo" }).click();
  await page.getByRole("menuitem", { name: "Projeto modelo" }).click();
  await page.getByRole("button", { name: "3D", exact: true }).click();
  await expect(view3d(page)).not.toHaveAttribute("data-solids", "0");
  const { x, y } = await middle(page);

  await page.mouse.click(x, y);
  await expect(page.getByText("Este pavimento é um bloco: dois cliques para entrar")).toBeVisible();
  await page.mouse.dblclick(x, y);
  const banner = page.getByText(/^Editando: .*\(×7\)$/);
  await expect(banner).toBeVisible();

  // One element inside, moved 800 mm along X by the keyboard: a single undo step.
  await page.mouse.click(x, y);
  await page.keyboard.type("mv");
  await page.mouse.click(x, y);
  await page.mouse.move(x + 60, y + 20, { steps: 3 });
  await expect(page.getByText("Clique no destino ou digite")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.type("800");
  await page.keyboard.press("Enter");
  await expect(undo(page)).toBeEnabled();
  await page.keyboard.press("Control+z");
  await expect(undo(page)).toBeDisabled();

  // The bucket paints the face under the pointer.
  await page.keyboard.type("b");
  await page.mouse.move(x + 5, y + 5, { steps: 3 });
  await expect(page.getByText("Clique para pintar")).toBeVisible();
  await page.mouse.click(x + 5, y + 5);
  await expect(undo(page)).toBeEnabled();
  await saveScreenshot(page, "space-paint.png");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(banner).toBeHidden();
});

test("shows one level alone, open and in isometric", async () => {
  const { page } = running;
  const every = Number(await view3d(page).getAttribute("data-solids"));
  await page.getByRole("button", { name: "Projeção e estilo" }).click();
  await page.getByRole("menuitemradio", { name: "Isolado" }).click();
  await expect(page.getByRole("menuitemradio", { name: "Axonométrica" })).toBeChecked();
  await expect
    .poll(async () => Number(await view3d(page).getAttribute("data-solids")))
    .toBeLessThan(every / 4);
  await saveScreenshot(page, "space-isolated.png");
  await page.getByRole("menuitemradio", { name: "Juntos" }).click();
  await expect(view3d(page)).toHaveAttribute("data-solids", String(every));
});
