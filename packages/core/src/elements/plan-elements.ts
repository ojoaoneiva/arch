/** Every 2D drawing kind of the core, for the composition root to register in one go. */
import { addElement } from "../commands/element-commands.ts";
import type { Command } from "../commands/command.ts";
import { newElementId, type ElementId, type LevelId } from "../ids.ts";
import type { ElementDefinition } from "../registry/registry.ts";
import { dimensionDefinition, hatchDefinition, textDefinition } from "./annotation-elements.ts";
import { commentDefinition, gridAxisDefinition, levelMarkDefinition } from "./markers.ts";
import { blockInsertDefinition } from "./block-insert.ts";
import { northArrowDefinition, scaleBarDefinition } from "./sheet-marks.ts";
import { imageDefinition } from "./image-element.ts";
import { arcDefinition, circleDefinition } from "./circle-arc.ts";
import { detailLineDefinition } from "./detail-line.ts";
import { polylineDefinition } from "./polyline.ts";

export const PLAN_ELEMENT_DEFINITIONS: readonly ElementDefinition[] = [
  detailLineDefinition,
  polylineDefinition,
  circleDefinition,
  arcDefinition,
  blockInsertDefinition,
  imageDefinition,
  textDefinition,
  dimensionDefinition,
  hatchDefinition,
  gridAxisDefinition,
  levelMarkDefinition,
  commentDefinition,
  northArrowDefinition,
  scaleBarDefinition,
];

/** Adds a plan element of any registered kind; the registry validates `props` on apply. */
export const addPlanElement = (
  levelId: LevelId,
  kind: string,
  props: object,
  id: ElementId = newElementId(),
): Command => addElement({ id, kind, levelId, props: props as Readonly<Record<string, unknown>> });
