import { vec2 } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { isValueKey, parseTyped, typedPoint } from "./typed-input.ts";

describe("typed input", () => {
  it("parses lengths, polar and offsets, with comma or point decimals", () => {
    expect(parseTyped("1200")).toEqual({ kind: "number", value: 1200 });
    expect(parseTyped("12,5")).toEqual({ kind: "number", value: 12.5 });
    expect(parseTyped("1000<90")).toEqual({ kind: "polar", length: 1000, degrees: 90 });
    expect(parseTyped("300;-400")).toEqual({ kind: "offset", delta: vec2(300, -400) });
    expect(parseTyped("abc")).toBeUndefined();
    expect(parseTyped("1<2<3")).toBeUndefined();
    expect(parseTyped("")).toBeUndefined();
  });

  it("turns values into points from the anchor", () => {
    const anchor = vec2(100, 100);
    expect(typedPoint({ kind: "number", value: 50 }, anchor, vec2(100, 300))).toEqual(
      vec2(100, 150),
    );
    const polar = typedPoint({ kind: "polar", length: 10, degrees: 90 }, anchor, undefined);
    expect(polar?.x).toBeCloseTo(100);
    expect(polar?.y).toBeCloseTo(110);
    expect(typedPoint({ kind: "offset", delta: vec2(1, 2) }, undefined, undefined)).toEqual(
      vec2(1, 2),
    );
    expect(typedPoint({ kind: "number", value: 5 }, undefined, undefined)).toBeUndefined();
    expect(typedPoint({ kind: "number", value: 5 }, anchor, anchor)).toEqual(vec2(105, 100));
  });

  it("knows which keys belong to a value", () => {
    expect(["1", ",", ";", "<", "-"].every(isValueKey)).toBe(true);
    expect(isValueKey("a")).toBe(false);
  });
});
