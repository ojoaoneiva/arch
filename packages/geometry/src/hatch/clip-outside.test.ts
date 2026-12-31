import { vec2 } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { joinRings } from "../polygon/regions.ts";
import { outsideCover } from "./clip-outside.ts";

const square = (x: number, y: number, size: number) => [
  vec2(x, y),
  vec2(x + size, y),
  vec2(x + size, y + size),
  vec2(x, y + size),
];

describe("outsideCover", () => {
  it("keeps what sticks out of the cover and what shows through its holes", () => {
    const cover = [[square(0, 0, 100), square(40, 40, 20)]];
    const pieces = outsideCover(vec2(-50, 50), vec2(150, 50), cover);
    expect(pieces.map(([a, b]) => [Math.round(a.x), Math.round(b.x)])).toEqual([
      [-50, 0],
      [40, 60],
      [100, 150],
    ]);
    expect(outsideCover(vec2(10, 10), vec2(90, 10), cover)).toEqual([]);
    expect(outsideCover(vec2(0, 200), vec2(50, 200), cover)).toHaveLength(1);
  });
});

describe("joinRings", () => {
  it("joins neighbours whose shared corners differ by rounding", () => {
    const joined = joinRings([square(0, 0, 100), square(100.000001, 0, 100)]);
    expect(joined).toHaveLength(1);
    expect(joined[0]).toHaveLength(1);
  });
});
