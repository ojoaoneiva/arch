import { vec3 } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { environmentOf } from "../environment/environment.ts";
import { skyColor, skyPicture } from "./photo-sky.ts";

const at = (z: number) => environmentOf({ sun: vec3(0, 1, z), weather: "clear", wind: 0 });
const light = (rgb: readonly number[]): number => rgb.reduce((a, b) => a + b, 0);

describe("the photorealistic render's sky (M11.17)", () => {
  it("is pink where the sun went down and blue overhead at dusk", () => {
    const dusk = at(-0.06);
    // The sun set to the north, which is -z in the scene.
    const sunset = skyColor(dusk, [0, 0.01, -1]);
    const overhead = skyColor(dusk, [0, 1, 0]);
    expect(sunset[0]).toBeGreaterThan(sunset[2]);
    expect(overhead[2]).toBeGreaterThan(overhead[0] * 2);
    expect(light(sunset)).toBeGreaterThan(light(skyColor(dusk, [0, 0.01, 1])));
  });

  it("gets darker from day to night, and is darker under the horizon", () => {
    const [day, night] = [at(0.7), at(-0.7)];
    expect(light(skyColor(day, [0, 1, 0]))).toBeGreaterThan(light(skyColor(night, [0, 1, 0])) * 10);
    expect(light(skyColor(day, [1, -0.01, 0]))).toBeLessThan(light(skyColor(day, [1, 0.01, 0])));
  });

  it("fills a picture with the ground in the first rows", () => {
    const picture = skyPicture(at(0.7), 16);
    expect(picture).toHaveLength(16 * 8 * 4);
    const red = (row: number): number => picture[16 * row * 4] ?? 0;
    expect(red(3)).toBeLessThan(red(4));
  });
});
