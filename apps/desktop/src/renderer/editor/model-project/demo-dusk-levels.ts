/** The levels of the house at dusk and how its lamps are set down. */
import type { DeviceProps, LightPatch } from "@grafita/core";
import { add, point, uuid, type Builder } from "./model-builder.ts";

export const GROUND = uuid(41, 2);
export const UPPER = uuid(41, 3);

interface Lamp {
  readonly at: readonly [number, number];
  readonly height: number;
  readonly rotation?: number;
  readonly length?: number;
  readonly light?: LightPatch;
  readonly level?: string;
}

export const lamp = (b: Builder, symbol: string, spec: Lamp): void => {
  const { at, height, rotation = 0, length, light, level = GROUND } = spec;
  const props: DeviceProps = {
    system: "lighting",
    symbol,
    position: point(at[0], at[1]),
    rotation,
    height,
    circuit: "",
    note: "",
    ...(length === undefined ? {} : { length }),
    ...(light === undefined ? {} : { light }),
  };
  add(b, "device", props, level);
};
