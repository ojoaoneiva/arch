/**
 * The garden and the people of the model project (M10.26, M10.27): palms and trees along the
 * lot, shrubs by the ramp and a few people on the site, so the illustrated styles have what
 * they draw. The working styles show the plants' symbols and no people.
 */
import { DEFAULT_ENTOURAGE, type EntourageFigure } from "@grafita/core";
import { add, point, type Builder } from "./model-builder.ts";
import { placer, type Placement } from "./demo-common.ts";

type Xy = readonly [number, number];

/** Model, place, and the ground's height there. */
const PLANTS: readonly [string, Xy, number, Placement][] = [
  ["coconut-palm", [-6500, -9500], -450, { variant: 1, seed: 3 }],
  ["coconut-palm", [-9000, -3000], 0, { variant: 2, seed: 8 }],
  ["tipuana", [22_500, -8500], -500, { variant: 1, seed: 4 }],
  ["beccariophoenix", [24_500, -1500], -50, { variant: 1, seed: 7 }],
  ["ficus", [-7500, 14_500], 500, { variant: 1, seed: 2 }],
  ["oak", [25_000, 15_500], 500, { variant: 0, seed: 5 }],
  ["areca", [5200, -4200], -150, { variant: 1, seed: 1 }],
  ["areca", [11_800, -4200], -150, { variant: 0, seed: 6 }],
  ["boxwood", [4800, -2200], -20, { variant: 2, seed: 1 }],
  ["boxwood", [12_200, -2200], -20, { variant: 2, seed: 2 }],
  ["banana", [-3800, 2500], 50, { variant: 1, seed: 9 }],
  ["guzmania", [3000, -3000], -80, { variant: 2, seed: 4 }],
];

const PEOPLE: readonly [EntourageFigure, Xy, number, number][] = [
  ["strolling", [8500, -8500], -450, Math.PI / 2],
  ["pair", [2000, -7500], -350, 0],
  ["walking", [14_500, -6800], -300, Math.PI],
  ["child", [3400, -7000], -320, 0],
];

/** `site` holds the garden, `ground` the pilotis, where one person waits. */
export const siteLife = (b: Builder, site: string, ground: string): void => {
  const plant = placer(b, site);
  for (const [model, xy, elevation, more] of PLANTS) plant(model, xy, { elevation, ...more });
  const person = (figure: EntourageFigure, [x, y]: Xy, elevation: number, rotation: number) =>
    ({ ...DEFAULT_ENTOURAGE, figure, position: point(x, y), elevation, rotation }) as const;
  for (const [figure, xy, elevation, rotation] of PEOPLE)
    add(b, "entourage", person(figure, xy, elevation, rotation), site);
  add(b, "entourage", person("waiting", [2600, 1500], 0, 0), ground);
};
