import { describe, expect, it } from "vitest";
import type { LevelId, SheetId, ViewId } from "../ids.ts";
import { addLevel, removeLevel } from "../commands/level-commands.ts";
import { putSheet, putView, removeSheet, removeView } from "../commands/view-commands.ts";
import { transaction } from "../commands/transaction.ts";
import { updateProject } from "../commands/phase-project-commands.ts";
import { fromSnapshot, toSnapshot } from "../model/snapshot.ts";
import type { Model } from "../model/model.ts";
import { emptyModel, level, testContext, toPlain, uid } from "../testing/support.ts";
import { deviceSchema } from "../bim/device.ts";
import { roomSchema } from "../bim/room.ts";
import type { Sheet, View } from "./views.ts";

const plan: View = {
  id: uid(10) as ViewId,
  name: "Planta baixa",
  kind: "plan",
  levelId: uid(1) as LevelId,
  template: "base",
  style: "technical",
  scale: 50,
  hidden: [],
};

const section: View = {
  ...plan,
  id: uid(11) as ViewId,
  name: "Corte AA",
  kind: "section",
  template: "general",
  line: { a: { x: 0, y: 2000 }, b: { x: 5000, y: 2000 } },
  depth: 6000,
};

const sheet: Sheet = {
  id: uid(20) as SheetId,
  number: "E01",
  name: "Planta baixa",
  size: "A1",
  viewports: [
    { view: plan.id, center: { x: 300, y: 300 } },
    { view: section.id, center: { x: 600, y: 300 } },
  ],
  revision: "R00",
  date: "2026-12-23",
};

const seeded = (): Model => {
  const r = transaction("seed", [
    addLevel(level(uid(1))),
    putView(plan),
    putView(section),
    putSheet(sheet),
  ]).apply(emptyModel(), testContext());
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value.model;
};

describe("views and sheets", () => {
  it("stores views and sheets and round-trips them through a snapshot", () => {
    const model = seeded();
    expect(model.views.size).toBe(2);
    const back = fromSnapshot(JSON.parse(JSON.stringify(toSnapshot(model))));
    expect(back.ok && toPlain(back.value)).toEqual(toPlain(model));
  });

  it("removes a view from the sheets that show it, and undo puts both back", () => {
    const model = seeded();
    const r = removeView(plan.id).apply(model, testContext());
    if (!r.ok) throw new Error("remove");
    expect(r.value.model.views.has(plan.id)).toBe(false);
    expect(r.value.model.sheets.get(sheet.id)?.viewports).toHaveLength(1);
    const undone = r.value.inverse.apply(r.value.model, testContext());
    expect(undone.ok && toPlain(undone.value.model)).toEqual(toPlain(model));
  });

  it("refuses invalid views, missing levels and sheets showing unknown views", () => {
    const model = seeded();
    const ctx = testContext();
    const noLine = putView({ ...section, line: undefined }).apply(model, ctx);
    expect(!noLine.ok && noLine.error.code).toBe("invalid-input");
    const lost = putView({ ...plan, levelId: uid(9) as LevelId }).apply(model, ctx);
    expect(!lost.ok && lost.error.code).toBe("level-not-found");
    const ghost = putSheet({
      ...sheet,
      viewports: [{ view: uid(99) as ViewId, center: { x: 0, y: 0 } }],
    }).apply(model, ctx);
    expect(!ghost.ok && ghost.error.code).toBe("view-not-found");
    const bad = putSheet({ ...sheet, date: "23/12/2026" }).apply(model, ctx);
    expect(!bad.ok && bad.error.code).toBe("invalid-input");
    expect(removeLevel(uid(1) as LevelId).apply(model, ctx).ok).toBe(false);
    const missing = removeView(uid(98) as ViewId).apply(model, ctx);
    expect(!missing.ok && missing.error.code).toBe("view-not-found");
    expect(removeSheet(uid(98) as SheetId).apply(model, ctx).ok).toBe(false);
  });

  it("keeps a saved 3D scene with its camera and sun, and refuses one without it (M5B.3)", () => {
    const model = seeded();
    const ctx = testContext();
    const scene3d: View = {
      ...plan,
      id: uid(12) as ViewId,
      name: "Vista 3D · 01",
      kind: "3d",
      template: "general",
      scene: {
        eye: { x: 9000, y: -9000, z: 7000 },
        target: { x: 2000, y: 2000, z: 0 },
        projection: "orthographic",
        style: "porcelain",
        sun: true,
        month: 6,
        hour: 21,
        weather: "rain",
        wind: 0.6,
        exposure: 1,
        lens: 16,
      },
    };
    const put = putView(scene3d).apply(model, ctx);
    if (!put.ok) throw new Error("put");
    const back = fromSnapshot(JSON.parse(JSON.stringify(toSnapshot(put.value.model))));
    const saved = back.ok ? back.value.views.get(scene3d.id)?.scene : undefined;
    expect([saved?.hour, saved?.weather, saved?.wind, saved?.exposure]).toEqual([
      21,
      "rain",
      0.6,
      1,
    ]);
    const windy = putView({ ...scene3d, scene: { ...scene3d.scene, wind: 2 } } as View);
    expect(windy.apply(model, ctx).ok).toBe(false);
    const bare = putView({ ...scene3d, scene: undefined }).apply(model, ctx);
    expect(!bare.ok && bare.error.code).toBe("invalid-input");
    const onPlan = putView({ ...plan, scene: scene3d.scene }).apply(model, ctx);
    expect(!onPlan.ok && onPlan.error.code).toBe("invalid-input");
  });

  it("keeps the new styles and the cut plane of a 3D scene (M5C.5, M5C.6)", () => {
    const model = seeded();
    const cut = { direction: "transversal", position: 4200 } as const;
    const scene3d: View = {
      ...plan,
      id: uid(13) as ViewId,
      kind: "3d",
      scene: {
        eye: { x: 9000, y: -9000, z: 7000 },
        target: { x: 0, y: 0, z: 0 },
        projection: "orthographic",
        style: "model-wood",
        sun: false,
        month: 6,
        hour: 9,
        cut,
      },
    };
    const kept = putView(scene3d).apply(model, testContext());
    if (!kept.ok) throw new Error("cut");
    const back = fromSnapshot(JSON.parse(JSON.stringify(toSnapshot(kept.value.model))));
    expect(back.ok && back.value.views.get(scene3d.id)?.scene?.cut).toEqual(cut);
  });

  it("replaces a view and a sheet, with an inverse that restores them", () => {
    const model = seeded();
    const ctx = testContext();
    const renamed = putView({ ...plan, name: "Pós-reforma" }).apply(model, ctx);
    if (!renamed.ok) throw new Error("rename");
    const back = renamed.value.inverse.apply(renamed.value.model, ctx);
    expect(back.ok && back.value.model.views.get(plan.id)?.name).toBe("Planta baixa");
    const removed = removeSheet(sheet.id).apply(model, ctx);
    if (!removed.ok) throw new Error("remove sheet");
    const restored = removed.value.inverse.apply(removed.value.model, ctx);
    expect(restored.ok && restored.value.model.sheets.has(sheet.id)).toBe(true);
  });

  it("migrates a v4 snapshot forward with no views nor sheets", () => {
    const v4: Record<string, unknown> = { ...toSnapshot(emptyModel()), version: 4 };
    delete v4["views"];
    delete v4["sheets"];
    const migrated = fromSnapshot(v4);
    expect(migrated.ok && migrated.value.views.size).toBe(0);
    const dangling = fromSnapshot({ ...toSnapshot(seeded()), views: [] });
    expect(!dangling.ok && dangling.error.code).toBe("dangling-view");
    const lostLevel = fromSnapshot({ ...toSnapshot(seeded()), levels: [], sheets: [] });
    expect(!lostLevel.ok && lostLevel.error.code).toBe("dangling-level");
  });

  it("keeps the title block fields and the finishes in the project", () => {
    const info = {
      stage: "Executivo",
      client: "Cliente",
      address: "Rua Exemplo, 100",
      responsible: "Responsável",
      registration: "CAU A000000-0",
      designer: "Projetista",
      office: "Estúdio",
    };
    const finishes = [{ code: "01", kind: "floor" as const, name: "Porcelanato 90×90" }];
    const r = updateProject({ info, finishes }).apply(emptyModel(), testContext());
    expect(r.ok && r.value.model.project.info?.registration).toBe("CAU A000000-0");
    const bad = updateProject({ info: { ...info, client: "a\u0007" } }).apply(
      emptyModel(),
      testContext(),
    );
    expect(bad.ok).toBe(false);
  });
});

describe("devices and room finishes", () => {
  it("validates a wall outlet and refuses control characters in its texts", () => {
    const outlet = {
      system: "electrical",
      symbol: "outlet-low",
      position: { x: 0, y: 75 },
      rotation: Math.PI / 2,
      height: 300,
      circuit: "1C",
      voltage: 127,
      note: "",
    };
    expect(deviceSchema.safeParse(outlet).success).toBe(true);
    expect(deviceSchema.safeParse({ ...outlet, voltage: 110 }).success).toBe(false);
    expect(deviceSchema.safeParse({ ...outlet, circuit: "1\nC" }).success).toBe(false);
  });

  it("accepts finish codes, floor level and ceiling height on a room", () => {
    const room = {
      seed: { x: 1, y: 1 },
      name: "Sala",
      number: "",
      finishes: { floor: "01", wall: "02", ceiling: "01", baseboard: "01" },
      floorLevel: -20,
      ceilingHeight: 2500,
      ceilingFinish: "gypsum",
    };
    expect(roomSchema.safeParse(room).success).toBe(true);
    expect(roomSchema.safeParse({ ...room, ceilingFinish: "glass" }).success).toBe(false);
  });
});

describe("what the drawing styles add to a view (M10.24)", () => {
  const styled: View = {
    ...section,
    style: "monochrome",
    ink: { color: "#b57b93", fill: 1 },
    perspective: { distance: 9000, vanish: { x: 2000, y: 1500 } },
    plainBackground: true,
  };

  const saved = (view: View) => {
    const ground = level(uid(1));
    const levels = new Map([[ground.id, ground]]);
    return fromSnapshot(toSnapshot({ ...emptyModel(), levels, views: new Map([[view.id, view]]) }));
  };

  it("keeps the new fields, and opens a view without them as it was", () => {
    for (const view of [styled, plan]) {
      const back = saved(view);
      expect(back.ok ? back.value.views.get(view.id) : back.error).toEqual(view);
    }
  });

  it("refuses an ink that is not a colour or a fill", () => {
    for (const ink of [
      { color: "blue", fill: 0 },
      { color: "#173289", fill: 2 },
    ])
      expect(saved({ ...styled, ink }).ok).toBe(false);
  });
});
