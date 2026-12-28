import { ROOM, type RoomProps } from "@grafita/core";
import { area, pointInRing } from "@grafita/geometry";
import { roomRegion } from "@grafita/views";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";
import { modelProject } from "./model-project.ts";

const open = () => {
  const onCommandError = vi.fn();
  const opened = openEditor(modelProject("Planta baixa – tipo"), {
    groundLevelName: "Térreo",
    onCommandError,
    translate: (key) => key,
  });
  if (!opened.ok) throw new Error(opened.error.code);
  return { session: opened.value, onCommandError };
};

describe("model project (M5B.8)", () => {
  it("opens as a valid project with two mirrored apartments", () => {
    const { session, onCommandError } = open();
    const model = session.document.model();
    const count = (kind: string) => [...model.elements.values()].filter((e) => e.kind === kind);
    expect(onCommandError).not.toHaveBeenCalled();
    // Seven doors in each apartment; the core's four on the ground floor and on the tipo.
    expect(count("door").length).toBe(2 * 7 + 2 * 4);
    expect(count("window").length).toBe(2 * 9 + 2);
    // Ground, tipo and roof slabs; the casa de máquinas's roof and the lift pit's floor.
    expect(count("slab")).toHaveLength(5);
    expect(count("grid-axis").map((a) => a.props["label"])).toEqual([
      "A",
      "B",
      "C",
      "D",
      "E",
      "1",
      "2",
      "3",
      "4",
    ]);
    // Every door and window stands in its wall.
    for (const o of [...count("door"), ...count("window")]) {
      const host = model.elements.get(o.props["hostId"] as never);
      expect(host?.kind).toBe("wall");
      const start = host?.props["start"] as { x: number; y: number };
      const end = host?.props["end"] as { x: number; y: number };
      const position = o.props["position"] as number;
      const halfWidth = (o.props["width"] as number) / 2;
      expect(position - halfWidth).toBeGreaterThanOrEqual(0);
      expect(position + halfWidth).toBeLessThanOrEqual(
        Math.hypot(end.x - start.x, end.y - start.y),
      );
    }
  });

  it("closes every room, the balcony by its separator", () => {
    const { session } = open();
    const model = session.document.model();
    const rooms = [...model.elements.values()].filter((e) => e.kind === ROOM);
    // Twelve rooms in each apartment, the core's six and the casa de máquinas on the roof.
    expect(rooms).toHaveLength(25);
    const unclosed = rooms.filter((room) => roomRegion(model, room) === undefined);
    expect(unclosed.map((r) => (r.props as unknown as RoomProps).name)).toEqual([]);
    for (const room of rooms) {
      const region = roomRegion(model, room) ?? [];
      const neighbours = rooms.filter((r) => r.id !== room.id && r.levelId === room.levelId);
      for (const other of neighbours) {
        expect(pointInRing((other.props as unknown as RoomProps).seed, region)).toBe(false);
      }
    }
    const living = rooms.find((r) => (r.props as unknown as RoomProps).name === "ESTAR / JANTAR");
    const m2 = area(living === undefined ? [] : (roomRegion(model, living) ?? [])) / 1e6;
    expect(m2).toBeGreaterThan(18);
    expect(m2).toBeLessThan(22);
    const balconies = rooms.filter((r) => (r.props as unknown as RoomProps).name === "VARANDA");
    const areas = balconies.map((r) => area(roomRegion(model, r) ?? []) / 1e6);
    expect(areas).toHaveLength(2);
    expect(areas[0]).toBeGreaterThan(3);
    expect(areas[0]).toBeLessThan(6);
    expect(areas[1]).toBeCloseTo(areas[0] ?? 0, 2);
  });

  it("annotates the plan like the design: chains, unit labels, title, scale and north", () => {
    const { session } = open();
    const model = session.document.model();
    const count = (kind: string) => [...model.elements.values()].filter((e) => e.kind === kind);
    // Partials and totals on four sides.
    expect(count("dimension")).toHaveLength(8);
    expect(count("text").map((t) => t.props["text"])).toEqual([
      "ELEVADOR",
      "APT 01",
      "APT 02",
      "PLANTA BAIXA – TIPO",
    ]);
    expect(count("north-arrow")).toHaveLength(1);
    expect(count("scale-bar")).toHaveLength(1);
    // The floors of the design: herringbone where it is dry, tiles where it is wet.
    const floors = new Set(count("room").map((r) => r.props["floorMaterial"]));
    expect([...floors].sort()).toEqual(["burnt-cement", "tile-23", "tile-48", "wood-herringbone"]);
  });

  it("places the north and the scale bar with one click each", () => {
    const { session } = open();
    const before = session.document.model().elements.size;
    session.activateTool("north");
    session.pointerMove({ x: 0, y: 0 }, 1);
    session.pointerDown({ x: 0, y: 0 }, 1);
    session.activateTool("scaleBar");
    session.pointerMove({ x: 0, y: -5000 }, 1);
    session.pointerDown({ x: 0, y: -5000 }, 1);
    expect(session.document.model().elements.size).toBe(before + 2);
  });

  it(
    "holds its sections, elevations and a 3D view, each drawn when opened",
    { timeout: 120_000 },
    () => {
      const { session, onCommandError } = open();
      const views = [...session.document.model().views.values()];
      expect(views.map((v) => v.kind)).toEqual([
        "section",
        "section",
        "elevation",
        "elevation",
        "elevation",
        "3d",
        "plan",
        "3d",
        "3d",
      ]);
      for (const view of views.filter((v) => v.kind !== "3d")) {
        session.openView({ kind: "view", id: view.id });
        expect(session.state().scene.primitives.length).toBeGreaterThan(50);
      }
      expect(onCommandError).not.toHaveBeenCalled();
    },
  );

  it("picks on the plan a 3D view shows, and shows no snap marks where nothing is picked", () => {
    const { session } = open();
    const views = [...session.document.model().views.values()];
    const view3d = views.find((v) => v.kind === "3d");
    const section = views.find((v) => v.kind === "section");
    if (view3d === undefined || section === undefined) throw new Error("missing views");
    session.openView({ kind: "view", id: view3d.id });
    session.pointerMove({ x: 0, y: 1500 }, 50);
    session.pointerDown({ x: 0, y: 1500 }, 50);
    const picked = [...session.state().selection];
    expect(picked.map((id) => session.document.model().elements.get(id)?.kind)).toEqual(["wall"]);
    session.openView({ kind: "view", id: section.id });
    session.pointerMove({ x: 3276, y: 1400 }, 50);
    expect(session.state().scene.preview).toHaveLength(0);
    expect(session.state().snapKind).toBeUndefined();
  });

  it("stands in a building: site, pilotis, seven typical floors and the roof (M5C.10)", () => {
    const { session } = open();
    const model = session.document.model();
    const levels = [...model.levels.values()].sort((a, b) => a.elevation - b.elevation);
    expect(levels.map((l) => l.name)).toEqual([
      "Implantação",
      "Térreo",
      "1º pavimento (tipo)",
      ...[2, 3, 4, 5, 6, 7].map((n) => `${String(n)}º pavimento`),
      "Cobertura",
    ]);
    const tipo = levels[2];
    expect(levels.filter((l) => l.repeats === tipo?.id)).toHaveLength(6);
    expect(session.levelId).toBe(tipo?.id);
    const kinds = [...model.elements.values()].map((e) => e.kind);
    const count = (kind: string) => kinds.filter((k) => k === kind).length;
    expect([count("elevator"), count("stair"), count("ramp"), count("terrain")]).toEqual([
      2, 2, 1, 1,
    ]);
    expect(count("column")).toBe(20);
    const roof = [...model.elements.values()].find((e) => e.levelId === levels.at(-1)?.id);
    expect(roof?.props["parapet"]).toBe(1100);
    const slab = [...model.elements.values()].find(
      (element) => element.kind === "slab" && element.levelId === tipo?.id,
    );
    const boundary = slab?.props["boundary"] as { x: number; y: number }[];
    expect(pointInRing({ x: 8500, y: 1500 }, boundary)).toBe(false);
    expect(pointInRing({ x: 6000, y: 1500 }, boundary)).toBe(true);
  });

  it("holds two sheets whose viewports name its views", () => {
    const { session } = open();
    const model = session.document.model();
    const sheets = [...model.sheets.values()];
    expect(sheets.map((s) => s.number)).toEqual(["A01", "A02"]);
    for (const sheet of sheets)
      for (const viewport of sheet.viewports) expect(model.views.has(viewport.view)).toBe(true);
  });
});
