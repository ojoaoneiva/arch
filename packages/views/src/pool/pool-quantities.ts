/** What a pool takes (M11.12): water, lining and coping, for Quantitativos. */
import type { Element, PoolProps } from "@grafita/core";
import { area } from "@grafita/geometry";
import { perimeter, type Row } from "../schedules/schedule-types.ts";
import { poolOf } from "./pool-parts.ts";

const waterDepth = (p: PoolProps): number => Math.max(0, p.depth - p.waterLevel);

export const poolRows = (pools: readonly Element[]): Row[] => {
  const sum = (f: (p: PoolProps) => number): number =>
    pools.reduce((total, e) => total + f(poolOf(e)), 0);
  return [
    ["schedule.item.waterArea", sum((p) => (waterDepth(p) > 0 ? area(p.boundary) : 0)) / 1e6, "m²"],
    ["schedule.item.waterVolume", sum((p) => area(p.boundary) * waterDepth(p)) / 1e9, "m³"],
    [
      "schedule.item.poolLining",
      sum((p) => area(p.boundary) + perimeter(p.boundary) * p.depth) / 1e6,
      "m²",
    ],
    ["schedule.item.coping", sum((p) => (p.coping > 0 ? perimeter(p.boundary) : 0)) / 1000, "m"],
  ];
};
