/**
 * The model project's sheets (M5B.8, board Prancha): the plan alone on an A1, then the sections
 * and elevations together on a second A1, each with the title block filled from the project.
 * Centres are paper millimetres; at 1:50 the plan takes about 420 × 320 mm, a long section or
 * elevation about 420 × 90 mm, and the title block the lower right 180 mm.
 */
import type { ModelSnapshot } from "@grafita/core";

type Sheet = ModelSnapshot["sheets"][number];
type At = readonly [number, number];

/** The view ids, by name, of what each sheet holds. */
export interface SheetViews {
  readonly plan: string;
  readonly sections: readonly [string, string];
  readonly elevations: readonly [string, string, string];
}

const sheet = (
  id: string,
  number: string,
  name: string,
  placed: readonly [string, At][],
): Sheet => ({
  id,
  number,
  name,
  size: "A1",
  viewports: placed.map(([view, [x, y]]) => ({ view, center: { x, y } })),
  revision: "R00",
  date: "",
});

export const modelSheets = (id: (n: number) => string, views: SheetViews): Sheet[] => [
  sheet(id(1), "A01", "Planta baixa", [[views.plan, [340, 330]]]),
  sheet(id(2), "A02", "Cortes e fachadas", [
    [views.sections[0], [260, 470]],
    [views.sections[1], [640, 470]],
    [views.elevations[0], [260, 320]],
    [views.elevations[1], [260, 170]],
    [views.elevations[2], [640, 320]],
  ]),
];
