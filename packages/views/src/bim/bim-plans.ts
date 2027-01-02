/** Plan representations of every building kind (M2), for the composition root. */
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import { furniturePlan } from "../furniture/furniture-plan.ts";
import { doorPlan, wallOpeningPlan, windowPlan } from "./opening-plan.ts";
import { columnPlan, foundationPlan } from "../structure/structure-model.ts";
import { elevatorPlan } from "../circulation/elevator-model.ts";
import {
  createRampPlan,
  createStairPlan,
  type CirculationLabels,
} from "../circulation/circulation-model.ts";
import { createRoomPlan, roomSeparatorPlan } from "./room-plan.ts";
import { railingPlan } from "../circulation/railing-model.ts";
import { ceilingPlan, floorPlan, slabPlan } from "./surface-plan.ts";
import { poolPlan } from "../pool/pool-model.ts";
import { wallPlan } from "./wall-plan.ts";
import { devicePlan } from "../technical/device-plan.ts";
import { joineryPlan } from "../joinery/joinery-model.ts";
import { object3dPlan } from "../object3d/object3d-model.ts";
import { entouragePlan } from "../figure/figure-plan.ts";
import { libraryObjectPlan } from "../library/library-object-model.ts";

const PLAIN_LABELS: CirculationLabels = {
  up: "UP",
  slope: (percent) => `${percent.toFixed(1)}%`,
};

export const bimPlans = (
  formatArea: (squareMetres: number) => string,
  labels: CirculationLabels = PLAIN_LABELS,
): readonly PlanRepresentation[] => [
  wallPlan,
  doorPlan,
  windowPlan,
  slabPlan,
  floorPlan,
  poolPlan,
  ceilingPlan,
  createRoomPlan(formatArea),
  roomSeparatorPlan,
  furniturePlan,
  devicePlan,
  joineryPlan,
  object3dPlan,
  wallOpeningPlan,
  columnPlan,
  foundationPlan,
  createStairPlan(),
  createRampPlan(labels),
  railingPlan,
  elevatorPlan,
  libraryObjectPlan,
  entouragePlan,
];
