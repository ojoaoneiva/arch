import { addElements, DEVICE, newElementId, type Element, type LevelId } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { roomSession } from "../space/space-testing.ts";
import { elementFields, fieldCommand } from "./element-fields.ts";
import { lightFields, sharedLight } from "./light-fields.ts";
import { propertyChange } from "./property-change.ts";

const lamp = (levelId: LevelId, symbol = "spot-round"): Element => ({
  id: newElementId(),
  kind: DEVICE,
  levelId,
  props: {
    system: "lighting",
    symbol,
    position: { x: 0, y: 0 },
    rotation: 0,
    height: 2600,
    circuit: "",
    note: "",
  },
});

const setup = () => {
  const { session } = roomSession();
  const { levelId } = session;
  const [a, b] = [lamp(levelId), lamp(levelId, "pendant")];
  session.execute(addElements([a, b]));
  const now = (e: Element) => session.document.model().elements.get(e.id) as Element;
  const edit = (e: Element, key: string, value: string): void => {
    const field = elementFields(session.document.model(), now(e)).find((f) => f.key === key);
    const command = field === undefined ? undefined : fieldCommand(now(e), field, value);
    if (command !== undefined) session.execute(command);
  };
  return { session, a, b, now, edit };
};

describe("a light in Properties (M11.6)", () => {
  it("keeps only what was changed, in the units of the panel", () => {
    const { a, now, edit } = setup();
    edit(a, "light.beam", "12");
    edit(a, "light.softness", "25");
    edit(a, "light.range", "4,5");
    expect(now(a).props["light"]).toEqual({ beam: 12, softness: 0.25, range: 4500 });
    edit(a, "light.beam", "900");
    expect(now(a).props["light"]).toMatchObject({ beam: 120 });
    edit(a, "light.lumens", "muito");
    expect(now(a).props["light"]).not.toHaveProperty("lumens");
  });

  it("gives up the colour when a temperature is typed", () => {
    const { a, now, edit } = setup();
    edit(a, "light.color", "#59d3c0");
    expect(now(a).props["light"]).toEqual({ color: "#59d3c0" });
    edit(a, "light.kelvin", "3000");
    expect(now(a).props["light"]).toEqual({ kelvin: 3000 });
  });

  it("shows what each shape has", () => {
    const keys = (symbol: string) =>
      lightFields(lamp("l" as LevelId, symbol)).map((f) => f.key.replace("light.", ""));
    expect(keys("spot-round")).toContain("turn");
    expect(keys("pendant")).not.toContain("beam");
    expect(keys("led-strip")).toContain("beam");
    expect(keys("led-strip")).not.toContain("turn");
  });

  it("changes a group of lights in one undo step", () => {
    const { session, a, b, now } = setup();
    expect(sharedLight([now(a), now(b)]).length).toBeGreaterThan(0);
    const { command } = propertyChange([now(a), now(b)], [], "light.lumens", "250");
    if (command !== undefined) session.execute(command);
    for (const e of [a, b]) expect(now(e).props["light"]).toEqual({ lumens: 250 });
    session.undo();
    expect(now(a).props["light"]).toBeUndefined();
  });
});
