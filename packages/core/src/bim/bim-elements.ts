/** Every building kind of the core (M2), for the composition root to register in one go. */
import type { ElementDefinition } from "../registry/registry.ts";
import { deviceDefinition } from "./device.ts";
import { elevatorDefinition } from "./elevator.ts";
import { furnitureDefinition } from "./furniture.ts";
import { joineryDefinition } from "./joinery.ts";
import { entourageDefinition } from "./entourage.ts";
import { libraryObjectDefinition } from "./library-object.ts";
import { object3dDefinition } from "./object3d.ts";
import { doorDefinition, wallOpeningDefinition, windowDefinition } from "./openings.ts";
import { rampDefinition, stairDefinition } from "./circulation.ts";
import { columnDefinition, foundationDefinition } from "./structure.ts";
import { terrainDefinition } from "./terrain.ts";
import { poolDefinition } from "./pool.ts";
import { roomDefinition } from "./room.ts";
import { roomSeparatorDefinition } from "./room-separator.ts";
import { railingDefinition } from "./railing.ts";
import { ceilingDefinition, floorDefinition, slabDefinition } from "./surfaces.ts";
import { wallDefinition } from "./wall.ts";

export const BIM_ELEMENT_DEFINITIONS: readonly ElementDefinition[] = [
  wallDefinition,
  doorDefinition,
  windowDefinition,
  slabDefinition,
  floorDefinition,
  ceilingDefinition,
  roomDefinition,
  roomSeparatorDefinition,
  furnitureDefinition,
  deviceDefinition,
  joineryDefinition,
  object3dDefinition,
  wallOpeningDefinition,
  columnDefinition,
  foundationDefinition,
  stairDefinition,
  rampDefinition,
  railingDefinition,
  terrainDefinition,
  poolDefinition,
  elevatorDefinition,
  libraryObjectDefinition,
  entourageDefinition,
];
