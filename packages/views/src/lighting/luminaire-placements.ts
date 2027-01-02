/**
 * Where the lights are (M7.5, M11.6): every luminaire shown in 3D, at its mounting height on
 * each level that draws it (pavimento tipo repeats it), in model millimetres; and the content
 * library's lamps (M8), where their light comes from.
 */
import {
  DEVICE,
  vec3,
  type DeviceProps,
  type Element,
  type ElementId,
  type Light,
  type Model,
  type Vec3,
} from "@grafita/core";
import { drawnOn, levelHeights, wanted, type SolidFilter } from "../solids/solids.ts";
import { libraryLamps } from "../library/library-placements.ts";
import { lightOf, presetLight } from "./light-presets.ts";

export interface LightPlacement {
  /** The same light in the next derivation, so a renderer can fade it instead of blinking. */
  readonly key: string;
  readonly source: ElementId;
  readonly at: Vec3;
  /** Where it points, a unit vector (points and lines too: a line's strip faces it). */
  readonly toward: Vec3;
  readonly light: Light;
  /** The height of the floor of its level: where its light bounces. */
  readonly floor: number;
}

const isLuminaire = (element: Element): boolean =>
  element.kind === DEVICE && (element.props as unknown as DeviceProps).system === "lighting";

/** Straight down leaning by the tilt towards where the symbol turns. */
export const lightDirection = (rotation: number, tilt: number): Vec3 => {
  const lean = (tilt * Math.PI) / 180;
  const level = Math.sin(lean);
  return vec3(level * Math.cos(rotation), level * Math.sin(rotation), -Math.cos(lean));
};

/** A line is lit by a few wide cones along it: no renderer here has true line lights. */
const LINE_STEP = 700;
const LINE_MOST = 8;
export const LINE_LENGTH = 1000;

const along = (device: DeviceProps, light: Light): readonly (readonly [number, Light])[] => {
  if (light.shape !== "line") return [[0, light]];
  const length = device.length ?? LINE_LENGTH;
  const count = Math.min(LINE_MOST, Math.max(1, Math.round(length / LINE_STEP)));
  const lumens = (light.lumens * length) / 1000 / count;
  return Array.from({ length: count }, (_, i) => [
    ((i + 0.5) / count - 0.5) * length,
    { ...light, shape: "spot", softness: 1, lumens },
  ]);
};

const ofDevice = (element: Element, height: number, copy: string): readonly LightPlacement[] => {
  const device = element.props as unknown as DeviceProps;
  const light = lightOf(device);
  if (light.switch === "off" || light.lumens === 0) return [];
  const { position, rotation } = device;
  const toward = lightDirection(rotation, light.tilt);
  return along(device, light).map(([offset, part], i) => ({
    key: `${element.id}@${copy}#${String(i)}`,
    source: element.id,
    at: vec3(
      position.x + offset * Math.cos(rotation),
      position.y + offset * Math.sin(rotation),
      height + device.height,
    ),
    toward,
    light: part,
    floor: height,
  }));
};

/** The lamps modelled in the library's furniture shine every way, a warm bulb each. */
const ofLibrary = (model: Model, filter: SolidFilter): readonly LightPlacement[] =>
  libraryLamps(model, filter).map(({ source, at }, i) => ({
    key: `${source}~${String(i)}`,
    source,
    at,
    toward: vec3(0, 0, -1),
    light: presetLight("pendant"),
    floor: at.z,
  }));

export const luminairePlacements = (
  model: Model,
  filter: SolidFilter = {},
): readonly LightPlacement[] => {
  const heights = levelHeights(model, filter.explode);
  const out: LightPlacement[] = [];
  for (const element of model.elements.values()) {
    if (!isLuminaire(element) || !wanted(element, filter)) continue;
    for (const id of drawnOn(model, element.levelId))
      if (filter.levels === undefined || filter.levels.has(id))
        out.push(...ofDevice(element, heights.get(id) ?? 0, id));
  }
  return [...out, ...ofLibrary(model, filter)];
};
