/**
 * Planting an area (M9): a mix of species set down over a rectangle of ground, as a landscape
 * designer fills a bed. The area is cut into square cells `spacing` mm apart; each cell gets a
 * plant with the chance `density` (so 1 fills every cell, 0.4 leaves gaps), set at a random
 * spot inside its cell (no rows), of a species drawn by weight, turned freely and scaled within
 * `scale`. The same seed always gives the same bed. It returns placements only, the model's
 * own library objects, so plan, 3D and render show the same plants; future tools (painting
 * vegetation, zones, gardens from parameters) can feed it any area.
 */
import { stream } from "../tools/bim/library-spread.ts";

export interface ScatterSpecies {
  readonly model: string;
  /** Relative share of the bed (any positive number). */
  readonly weight: number;
  /** How many variants the model has; each plant takes one at random. */
  readonly variants?: number;
}

export interface ScatterRequest {
  /** [x0, y0, x1, y1], mm. */
  readonly area: readonly [number, number, number, number];
  readonly species: readonly ScatterSpecies[];
  /** Distance between cells, mm. */
  readonly spacing: number;
  /** Chance a cell gets a plant, 0 to 1. */
  readonly density: number;
  /** Smallest and largest scale. */
  readonly scale: readonly [number, number];
  readonly seed: number;
}

export interface ScatteredPlant {
  readonly model: string;
  readonly x: number;
  readonly y: number;
  readonly rotation: number;
  readonly scale: number;
  readonly variant: number;
  readonly seed: number;
}

const pick = (species: readonly ScatterSpecies[], r: number): ScatterSpecies | undefined => {
  const total = species.reduce((sum, s) => sum + Math.max(0, s.weight), 0);
  let left = r * total;
  for (const s of species) {
    left -= Math.max(0, s.weight);
    if (left < 0) return s;
  }
  return species.at(-1);
};

interface Cell {
  readonly x: number;
  readonly y: number;
  readonly step: number;
}

/** The plant of one cell, if it gets one; reads seven numbers of the stream either way. */
const plantIn = (
  request: ScatterRequest,
  cell: Cell,
  next: () => number,
  index: number,
): ScatteredPlant | undefined => {
  const [chance, jx, jy, r, turn, size, v] = [
    next(),
    next(),
    next(),
    next(),
    next(),
    next(),
    next(),
  ];
  const species = pick(request.species, r);
  if (chance >= request.density || species === undefined) return undefined;
  const [low, high] = request.scale;
  return {
    model: species.model,
    x: Math.min(request.area[2], cell.x + jx * cell.step),
    y: Math.min(request.area[3], cell.y + jy * cell.step),
    rotation: turn * 2 * Math.PI,
    scale: low + size * (high - low),
    variant: Math.floor(v * (species.variants ?? 1)),
    seed: Math.floor(v * 100_000) + index,
  };
};

/** The plants of a bed, cell by cell. */
export const scatterPlants = (request: ScatterRequest): ScatteredPlant[] => {
  const next = stream(request.seed);
  const [x0, y0, x1, y1] = request.area;
  const step = Math.max(100, request.spacing);
  const plants: ScatteredPlant[] = [];
  for (let y = y0; y < y1; y += step)
    for (let x = x0; x < x1; x += step) {
      const plant = plantIn(request, { x, y, step }, next, plants.length);
      if (plant !== undefined) plants.push(plant);
    }
  return plants;
};
