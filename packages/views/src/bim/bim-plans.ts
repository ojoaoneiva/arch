/** Plan representations of every building kind (M2), for the composition root. */
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import { furniturePlan } from "../furniture/furniture-plan.ts";
import { doorPlan, windowPlan } from "./opening-plan.ts";
import { createRoomPlan } from "./room-plan.ts";
import { ceilingPlan, floorPlan, slabPlan } from "./surface-plan.ts";
import { wallPlan } from "./wall-plan.ts";
import { devicePlan } from "../technical/device-plan.ts";
import { joineryPlan } from "../joinery/joinery-model.ts";
import { object3dPlan } from "../object3d/object3d-model.ts";

export const bimPlans = (
  formatArea: (squareMetres: number) => string,
): readonly PlanRepresentation[] => [
  wallPlan,
  doorPlan,
  windowPlan,
  slabPlan,
  floorPlan,
  ceilingPlan,
  createRoomPlan(formatArea),
  furniturePlan,
  devicePlan,
  joineryPlan,
  object3dPlan,
];
