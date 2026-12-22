// M0-B6 acceptance: the app creates, saves and reopens an empty project through dialogs.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { launchApp, stubDialogs } from "./app.ts";

interface View {
  readonly title: string | null;
  readonly snapshot: { readonly project: { readonly id: string } };
}
type Reply = { ok: true; value: View } | { ok: false; error: { code: string } };

test("create, save as, close and reopen an empty project", async () => {
  const running = await launchApp();
  const file = join(running.dir, "casa.grafita");
  await stubDialogs(running.app, file);

  const result = await running.page.evaluate(async () => {
    const api = (globalThis as Record<string, unknown>)["grafita"] as {
      project: Record<string, (arg?: unknown) => Promise<Reply>>;
    };
    const p = api.project as Record<
      "create" | "saveAs" | "close" | "open",
      (a?: unknown) => Promise<Reply>
    >;
    const created = await p.create("Casa");
    if (!created.ok) return { created };
    const saved = await p.saveAs(created.value.snapshot);
    await p.close();
    const reopened = await p.open();
    return { created, saved, reopened };
  });

  expect(result.created.ok).toBe(true);
  expect(result.saved).toMatchObject({ ok: true, value: { title: "casa.grafita" } });
  expect(existsSync(file)).toBe(true);
  const id = result.created.ok ? result.created.value.snapshot.project.id : "";
  expect(result.reopened).toMatchObject({ ok: true, value: { snapshot: { project: { id } } } });

  // M0-B9: the local log exists and never contains the user's folders.
  const log = readFileSync(join(running.dir, "profile", "logs", "grafita.log"), "utf8");
  expect(log).toContain("app-started");
  expect(log).not.toContain(running.dir);
  await running.quit();
});
