import { describe, expect, it } from "vitest";
import { mirrorTurns, type MirrorPace, type MirrorTurns } from "./mirror-turns.ts";

const pool = { name: "pool" };
const pane = { name: "pane" };

/** The names drawn in each frame, when `inSight` all ask. */
const play = (turns: MirrorTurns, pace: MirrorPace, inSight: readonly { name: string }[], n = 1) =>
  Array.from({ length: n }, () => {
    turns.begin(pace);
    return inSight.filter((m) => turns.ask(m)).map((m) => m.name);
  });

describe("mirrorTurns", () => {
  it("draws every mirror when the machine keeps up", () => {
    expect(play(mirrorTurns(), "all", [pool, pane], 2)).toEqual([
      ["pool", "pane"],
      ["pool", "pane"],
    ]);
  });

  it("draws one at a time, every other frame, in turns", () => {
    const turns = mirrorTurns();
    play(turns, "all", [pool, pane]);
    const names = play(turns, "turns", [pool, pane], 9).flat();
    expect(names).toEqual(["pool", "pane", "pool", "pane"]);
  });

  it("does not wait for a mirror that left the picture", () => {
    const turns = mirrorTurns();
    play(turns, "all", [pool, pane]);
    play(turns, "turns", [pool, pane]);
    expect(play(turns, "turns", [pool], 8).flat().length).toBeGreaterThanOrEqual(3);
  });

  it("draws a mirror that was never drawn, whatever the pace", () => {
    expect(play(mirrorTurns(), "still", [pool], 2)).toEqual([["pool"], []]);
  });

  it("is stale until the mirrors that waited are drawn", () => {
    const turns = mirrorTurns();
    play(turns, "all", [pool, pane]);
    expect(turns.stale()).toBe(false);
    play(turns, "turns", [pool, pane], 2);
    expect(turns.stale()).toBe(true);
    play(turns, "all", [pool, pane]);
    expect(turns.stale()).toBe(false);
  });

  it("is not stale for what stood still", () => {
    const turns = mirrorTurns();
    play(turns, "all", [pool]);
    play(turns, "still", [pool], 3);
    expect(turns.stale()).toBe(false);
  });
});
