/**
 * Devices in plan (M3.8): the library symbol at the device's placement and its circuit next to
 * it, upright whatever the symbol's rotation. 220 V points are red, the rest blue.
 */
import { DEVICE, type DeviceProps, type Element } from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import { drawSymbol, technicalSymbol } from "./symbols.ts";

/** Circuit labels: 1.4 mm at 1:50. */
export const CIRCUIT_HEIGHT = 70;

export const deviceLabelPoint = (device: DeviceProps): { x: number; y: number } => {
  const local = technicalSymbol(device.symbol)?.label ?? { x: 150, y: 120 };
  const c = Math.cos(device.rotation);
  const s = Math.sin(device.rotation);
  return {
    x: device.position.x + local.x * c - local.y * s,
    y: device.position.y + local.x * s + local.y * c,
  };
};

export const drawDevice = (element: Element): readonly DrawingPrimitive[] => {
  const device = element.props as unknown as DeviceProps;
  const tone = device.voltage === 220 ? "red" : "blue";
  const symbol = drawSymbol(device.symbol, {
    source: element.id,
    position: device.position,
    rotation: device.rotation,
    tone,
    length: device.length,
  });
  if (device.circuit === "") return symbol;
  const label: DrawingPrimitive = {
    kind: "text",
    source: element.id,
    position: deviceLabelPoint(device),
    text: device.circuit,
    height: CIRCUIT_HEIGHT,
    rotation: 0,
    align: "center",
    style: tone === "red" ? "note" : "electrical",
  };
  return [...symbol, label];
};

export const devicePlan: PlanRepresentation = { kind: DEVICE, draw: drawDevice };
