// M10 acceptance: enter a pavimento tipo in 3D, move, paint and isolate, all through commands.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { canScreenshot, launchApp, saveScreenshot, type RunningApp } from "./app.ts";

// Runners without a GPU draw the building in software: seconds per frame, not milliseconds.
test.describe.configure({ timeout: 180_000 });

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

/** How many pixels of the picture are clearly bluer than red: the selection's colour. */
const bluePixels = async (page: Page): Promise<number> => {
  const picture = (await view3d(page).screenshot()).toString("base64");
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width: image.width, height: image.height });
    const context = canvas.getContext("2d");
    if (context === null) return 0;
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, image.width, image.height).data;
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4)
      if ((pixels[i + 2] ?? 0) - (pixels[i] ?? 0) > 60) count += 1;
    return count;
  }, picture);
};

test("shows what is selected in every working style (M10.5)", async () => {
  test.skip(!canScreenshot, "needs a picture of the page");
  const { page } = running;
  const menu = page.getByRole("button", { name: "Projeção e estilo" });
  // The menu covers the middle of a small window: it is closed before the clicks.
  if ((await menu.getAttribute("aria-expanded")) === "true") await menu.click();
  const { x, y } = await middle(page);
  await page.mouse.dblclick(x, y);
  await expect(page.getByText(/^Editando: /)).toBeVisible();
  for (const style of ["Maquete de papel", "Maquete de madeira", "Padrão (cinza)"]) {
    await menu.click();
    await page.getByRole("menuitemradio", { name: style }).click();
    // Closing it leaves the pointer off the model: only the selection is blue, not the hover.
    await menu.click();
    const before = await bluePixels(page);
    await page.mouse.click(x, y);
    await menu.hover();
    await expect.poll(() => bluePixels(page), { message: style }).toBeGreaterThan(before + 200);
    await page.keyboard.press("Escape");
  }
});
