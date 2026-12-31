/**
 * Electrical points and luminaires (M3.8): one click places the device. Symbols that sit on a
 * wall (outlets, switches, sconces) snap to the nearest wall face and turn so their base touches
 * it; the others go where the click is. The symbol comes from the defaults: the last one chosen
 * in the properties of a device of the same system.
 */
import {
  addElement,
  DEVICE,
  newElementId,
  type DeviceSystem,
  type Element,
  type ElementId,
  type Vec2,
} from "@grafita/core";
import { anchorOnWall, drawDevice, technicalSymbol } from "@grafita/views";
import type { BimDefaults } from "./bim-defaults.ts";
import { hintOnly, PREVIEW_SOURCE, type Tool, type ToolContext, type ToolStep } from "../tool.ts";

export const DEVICE_HINTS = {
  electrical: "hint.devicePlace",
  lighting: "hint.luminairePlace",
  wall: "hint.deviceWall",
  finish: "hint.symbolPlace",
} as const;

/** How far from a wall face a wall symbol still finds it, in millimetres. */
export const WALL_REACH = 800;

/** Mounting heights (mm above the floor) by symbol; others use the system's default. */
const HEIGHTS: Readonly<Record<string, number>> = {
  "outlet-low": 300,
  "outlet-mid": 1100,
  "outlet-high": 2000,
  "outlet-floor": 0,
  sconce: 1800,
  ac: 2200,
  panel: 1500,
  "garden-spike": 120,
  bollard: 500,
  "table-lamp": 650,
  "pool-light": -600,
};
const SYSTEM_HEIGHT: Readonly<Record<DeviceSystem, number>> = {
  electrical: 1100,
  lighting: 2600,
  finish: 0,
};

const placement = (
  context: ToolContext,
  symbolId: string,
  point: Vec2,
): { readonly position: Vec2; readonly rotation: number } | undefined => {
  if (technicalSymbol(symbolId)?.onWall !== true) return { position: point, rotation: 0 };
  const anchor = anchorOnWall(context.model, context.levelId, point, WALL_REACH);
  return anchor === undefined
    ? undefined
    : { position: anchor.position, rotation: anchor.rotation };
};

/** "any" is the Símbolos tool (M5B.16): its symbol decides the system. "figure": Figuras. */
type Which = DeviceSystem | "any" | "figure";

/** The light the active tool sets down, when it sets one down. */
export const lightingSymbol = (
  toolId: string | undefined,
  { figure, lightingSymbol: luminaire }: BimDefaults,
): string | undefined => {
  if (toolId === "figures") return figure.light;
  return toolId === "luminaire" ? luminaire : undefined;
};

export const deviceHeight = (symbol: string, system: DeviceSystem): number =>
  HEIGHTS[symbol] ?? SYSTEM_HEIGHT[system];

const chosen = (context: ToolContext, which: Which): readonly [DeviceSystem, string] => {
  const { defaults } = context;
  if (which === "lighting") return [which, defaults.lightingSymbol];
  if (which === "figure") return ["lighting", defaults.figure.light ?? defaults.lightingSymbol];
  if (which === "electrical") return [which, defaults.electricalSymbol];
  return [technicalSymbol(defaults.symbol)?.system ?? "electrical", defaults.symbol];
};

const deviceAt = (
  context: ToolContext,
  which: Which,
  point: Vec2,
  id: ElementId,
): Element | undefined => {
  const [system, symbol] = chosen(context, which);
  const place = placement(context, symbol, point);
  if (place === undefined) return undefined;
  return {
    id,
    kind: DEVICE,
    levelId: context.levelId,
    props: {
      system,
      symbol,
      ...place,
      height: deviceHeight(symbol, system),
      circuit: "",
      note: "",
    },
  };
};

const HINTS: Readonly<Record<Which, string>> = {
  ...DEVICE_HINTS,
  any: "hint.symbolPlace",
  figure: "hint.lightPlace",
};

export const createDeviceTool = (system: Which): Tool => {
  const waiting = (): ToolStep => hintOnly(HINTS[system]);
  return {
    start: waiting,
    pointerDown: (context, point) => {
      const device = deviceAt(context, system, point, newElementId());
      return device === undefined
        ? hintOnly(DEVICE_HINTS.wall)
        : { ...waiting(), command: addElement(device) };
    },
    pointerMove: (context, cursor) => {
      const device = deviceAt(context, system, cursor, PREVIEW_SOURCE);
      return device === undefined
        ? hintOnly(DEVICE_HINTS.wall)
        : { ...waiting(), preview: drawDevice(device).filter((p) => p.kind !== "fill") };
    },
  };
};
