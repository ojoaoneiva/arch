import { describe, expect, it } from "vitest";
import { editActionFor, type KeyChord } from "./edit-shortcuts.ts";

const chord = (key: string, extra: Partial<KeyChord> = {}): KeyChord => ({
  key,
  ctrlKey: true,
  metaKey: false,
  shiftKey: false,
  altKey: false,
  ...extra,
});

describe("edit shortcuts", () => {
  it("maps the standard Ctrl chords", () => {
    expect(editActionFor(chord("z"))).toBe("undo");
    expect(editActionFor(chord("Y"))).toBe("redo");
    expect(editActionFor(chord("Z", { shiftKey: true }))).toBe("redo");
    expect(editActionFor(chord("s"))).toBe("save");
    expect(editActionFor(chord("S", { shiftKey: true }))).toBe("saveAs");
    expect(editActionFor(chord("o", { ctrlKey: false, metaKey: true }))).toBe("open");
    expect(editActionFor(chord("n"))).toBe("new");
    expect(editActionFor(chord("a"))).toBe("selectAll");
    expect(["c", "x", "v", "d"].map((k) => editActionFor(chord(k)))).toEqual([
      "copy",
      "cut",
      "paste",
      "duplicate",
    ]);
  });

  it("ignores plain keys, Alt chords and unknown keys", () => {
    expect(editActionFor(chord("z", { ctrlKey: false }))).toBeUndefined();
    expect(editActionFor(chord("z", { altKey: true }))).toBeUndefined();
    expect(editActionFor(chord("q"))).toBeUndefined();
  });
});
