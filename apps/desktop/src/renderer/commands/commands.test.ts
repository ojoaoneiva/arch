import { describe, expect, it } from "vitest";
import { createCommandRegistry, layoutCommandIds, type AppCommand } from "./command-registry.ts";
import {
  DEFAULT_COMMANDS,
  KEYBOARD_COMMANDS,
  MODIFY_LAYOUT,
  TOOLBAR_LAYOUT,
} from "./default-commands.ts";
import { feedLine, suggestions, type LineEffect } from "./command-line.ts";

const registry = createCommandRegistry(DEFAULT_COMMANDS);

/** Types the keys into an empty bar; returns the last effect that did something. */
const typeKeys = (keys: readonly string[]): { text: string; effect: LineEffect } => {
  let text = "";
  let effect: LineEffect = { kind: "none" };
  for (const key of keys) {
    const step = feedLine(registry, text, key);
    text = step.text;
    if (step.effect.kind !== "none") effect = step.effect;
  }
  return { text, effect };
};
const ran = (keys: string): string | undefined => {
  const { effect } = typeKeys(Array.from(keys));
  return effect.kind === "run" ? effect.command.id : undefined;
};

describe("command registry", () => {
  it("groups the toolbar and the Modify column like the approved layout", () => {
    expect(TOOLBAR_LAYOUT.map((group) => group.length)).toEqual([6, 3, 2, 2, 4, 2, 4, 5]);
    expect(MODIFY_LAYOUT.map((section) => section.length)).toEqual([1, 10, 1, 2, 1]);
  });

  it("places every command exactly once, and only known commands", () => {
    const placed = [
      ...layoutCommandIds(TOOLBAR_LAYOUT),
      ...layoutCommandIds(MODIFY_LAYOUT),
      ...KEYBOARD_COMMANDS.map((c) => c.id),
    ];
    expect(new Set(placed).size).toBe(placed.length);
    expect([...placed].sort()).toEqual(DEFAULT_COMMANDS.map((c) => c.id).sort());
  });

  it("refuses duplicate ids and shortcuts", () => {
    const wall: AppCommand = {
      id: "wall",
      labelKey: "x",
      icon: "building/wall",
      shortcut: "WA",
    };
    expect(() => createCommandRegistry([wall, wall])).toThrow("duplicate command");
    expect(() => createCommandRegistry([wall, { ...wall, id: "w2", shortcut: "wa" }])).toThrow(
      "duplicate shortcut",
    );
  });

  it("finds commands by shortcut, case-insensitive", () => {
    expect(registry.byShortcut("li")?.id).toBe("line");
    expect(registry.byShortcut("ZZ")).toBeUndefined();
  });
});

describe("command bar", () => {
  it("runs unique sequences at once and the others on Space or Enter", () => {
    expect(ran("WA")).toBe("wall");
    expect(ran("H")).toBe("hatch");
    expect(ran("PL")).toBe("polyline");
    expect(ran("L")).toBeUndefined();
    expect(ran("L ")).toBe("line");
    expect(ran("LI")).toBe("line");
    expect(typeKeys(["C", "Enter"]).effect).toMatchObject({
      kind: "run",
      command: { id: "circle" },
    });
    expect(typeKeys(["E", " "]).effect).toMatchObject({ kind: "run", command: { id: "delete" } });
    expect(ran("EX")).toBe("extend");
  });

  it("collects values, confirms, cancels and edits", () => {
    expect(typeKeys(["1", "2", ",", "5", "Enter"]).effect).toEqual({ kind: "value", text: "12,5" });
    expect(typeKeys(["1", "<", "9", "0", " "]).effect).toEqual({ kind: "value", text: "1<90" });
    expect(typeKeys(["Enter"]).effect).toEqual({ kind: "confirm" });
    expect(typeKeys(["Escape"]).effect).toEqual({ kind: "cancel" });
    expect(typeKeys(["Q", "Escape"])).toEqual({ text: "", effect: { kind: "none" } });
    expect(typeKeys(["1", "2", "Backspace"]).text).toBe("1");
    expect(typeKeys(["1", "a"]).text).toBe("1");
    expect(typeKeys(["Q", "Q", "Enter"]).effect).toEqual({ kind: "none" });
  });

  it("suggests the commands a prefix can still become", () => {
    expect(suggestions(registry, "C").map((c) => c.id)).toEqual(
      expect.arrayContaining(["circle", "copy"]),
    );
    expect(suggestions(registry, "12")).toEqual([]);
    expect(suggestions(registry, "")).toEqual([]);
  });
});
