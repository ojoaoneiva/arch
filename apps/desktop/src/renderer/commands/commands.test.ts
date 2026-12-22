import { describe, expect, it } from "vitest";
import { createCommandRegistry, layoutCommandIds, type AppCommand } from "./command-registry.ts";
import { DEFAULT_COMMANDS, MODIFY_LAYOUT, TOOLBAR_LAYOUT } from "./default-commands.ts";
import { EMPTY_SEQUENCE, feedKey, SEQUENCE_TIMEOUT_MS } from "./shortcut-sequence.ts";

const registry = createCommandRegistry(DEFAULT_COMMANDS);

const typeKeys = (keys: string, start = 0, gap = 100): AppCommand | undefined => {
  let state = EMPTY_SEQUENCE;
  let fired: AppCommand | undefined;
  Array.from(keys).forEach((key, i) => {
    const step = feedKey(registry, state, key, start + i * gap);
    state = step.state;
    fired = step.command ?? fired;
  });
  return fired;
};

describe("command registry", () => {
  it("groups the toolbar and the Modify column like the approved layout", () => {
    expect(TOOLBAR_LAYOUT.map((group) => group.length)).toEqual([6, 3, 2, 2, 3, 2, 4, 5]);
    expect(MODIFY_LAYOUT.map((section) => section.length)).toEqual([1, 10, 1, 2, 1]);
  });

  it("places every command exactly once, and only known commands", () => {
    const placed = [...layoutCommandIds(TOOLBAR_LAYOUT), ...layoutCommandIds(MODIFY_LAYOUT)];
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

describe("shortcut sequences", () => {
  it("fires two-letter and one-letter shortcuts", () => {
    expect(typeKeys("LI")?.id).toBe("line");
    expect(typeKeys("WA")?.id).toBe("wall");
    expect(typeKeys("H")?.id).toBe("hatch");
  });

  it("resets on non-letters, unknown prefixes and pauses", () => {
    expect(typeKeys("L1I")).toBeUndefined();
    expect(typeKeys("QLI")?.id).toBe("line");
    expect(typeKeys("LI", 0, SEQUENCE_TIMEOUT_MS + 1)).toBeUndefined();
    expect(feedKey(registry, { typed: "L", at: 0 }, "Escape", 10).state).toEqual(EMPTY_SEQUENCE);
  });
});
