import { ROOM, type RoomProps } from "@grafita/core";
import { area } from "@grafita/geometry";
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
    expect(count("wall").length).toBe(2 + 2 * 11);
    expect(count("door").length).toBe(2 * 9);
    expect(count("window").length).toBe(2 * 7);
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
    for (const o of [...count("door"), ...count("window")])
      expect(model.elements.get(o.props["hostId"] as never)?.kind).toBe("wall");
  });

  it("closes every room, the balcony by its separator", () => {
    const { session } = open();
    const model = session.document.model();
    const rooms = [...model.elements.values()].filter((e) => e.kind === ROOM);
    expect(rooms).toHaveLength(20);
    const unclosed = rooms.filter((room) => roomRegion(model, room) === undefined);
    expect(unclosed.map((r) => (r.props as unknown as RoomProps).name)).toEqual([]);
    const living = rooms.find((r) => (r.props as unknown as RoomProps).name === "ESTAR / JANTAR");
    const m2 = area(living === undefined ? [] : (roomRegion(model, living) ?? [])) / 1e6;
    expect(m2).toBeGreaterThan(18);
    expect(m2).toBeLessThan(22);
  });
});
