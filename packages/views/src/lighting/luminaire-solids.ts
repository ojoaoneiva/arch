/**
 * The body of a luminaire in 3D (M11.6): a small plain volume where its light comes from, so it
 * can be seen lit and clicked. A drawing never shows it: plans and sections use the symbol.
 */
import { DEVICE, lightColor, type DeviceProps, type Element } from "@grafita/core";
import { extrude, mergeMeshes, type Mesh } from "@grafita/geometry";
import type { Solid, SolidRepresentation } from "../solids/solids.ts";
import { lightOf } from "./light-presets.ts";
import { LINE_LENGTH } from "./luminaire-placements.ts";

const STEPS = 16;
const METAL = [0.16, 0.16, 0.17] as const;

type At = { readonly x: number; readonly y: number };

const disc = ({ x, y }: At, radius: number): At[] =>
  Array.from({ length: STEPS }, (_, i) => {
    const t = (2 * Math.PI * i) / STEPS;
    return { x: x + radius * Math.cos(t), y: y + radius * Math.sin(t) };
  });

/** A round body: rings of a radius each, stacked from `z`. */
const turned = (at: At, z: number, rings: readonly (readonly [number, number])[]): Mesh => {
  let base = z;
  return mergeMeshes(
    rings.map(([radius, height]) => {
      const mesh = extrude(disc(at, radius), base, base + height);
      base += height;
      return mesh;
    }),
  );
};

const strip = ({ position, rotation, length }: DeviceProps, z: number, half: number): Mesh => {
  const reach = (length ?? LINE_LENGTH) / 2;
  const [c, s] = [Math.cos(rotation), Math.sin(rotation)];
  const ring = [
    [-reach, -half],
    [reach, -half],
    [reach, half],
    [-reach, half],
  ].map(([a = 0, b = 0]) => ({ x: position.x + a * c - b * s, y: position.y + a * s + b * c }));
  return extrude(ring, z, z + 2 * half);
};

interface Body {
  /** What shines. */
  readonly glow: Mesh;
  /** What holds it, in dark metal. */
  readonly body?: Mesh;
}

type Shape = (device: DeviceProps) => Body;

/** Recessed in the ceiling: its face a hair below the plane it is mounted on. */
const recessed: Shape = ({ position, height }) => ({
  glow: turned(position, height - 6, [[42, 6]]),
});
const projector: Shape = ({ position, height }) => ({
  glow: turned(position, height - 8, [[32, 8]]),
  body: turned(position, height, [[40, 90]]),
});
const linear: Shape = (device) => ({ glow: strip(device, device.height - 20, 10) });

const SHAPES: Readonly<Record<string, Shape>> = {
  "spot-square": recessed,
  "spot-round": recessed,
  "spot-adjustable": projector,
  "spot-free": projector,
  "panel-light": ({ position, height }) => ({ glow: turned(position, height - 8, [[150, 8]]) }),
  "garden-spike": ({ position, height }) => ({
    glow: turned(position, height, [[30, 8]]),
    body: turned(position, height - 120, [
      [8, 40],
      [36, 80],
    ]),
  }),
  "pool-light": ({ position, height }) => ({ glow: turned(position, height - 60, [[60, 120]]) }),
  bollard: ({ position, height }) => ({
    glow: turned(position, height - 40, [[45, 60]]),
    body: turned(position, 0, [[45, Math.max(10, height - 40)]]),
  }),
  "table-lamp": ({ position, height }) => ({
    glow: turned(position, height - 110, [
      [120, 110],
      [90, 90],
    ]),
    body: turned(position, height - 320, [
      [70, 20],
      [12, 190],
    ]),
  }),
  "led-strip": (device) => ({ glow: strip(device, device.height - 6, 5) }),
  profile: linear,
  track: linear,
};

/** Pendants, sconces and plain points: a globe in three rings. */
const globe: Shape = ({ position, height }) => ({
  glow: turned(position, height - 80, [
    [55, 35],
    [80, 90],
    [55, 35],
  ]),
});

const solidsOf = (element: Element): readonly Solid[] => {
  const device = element.props as unknown as DeviceProps;
  if (device.system !== "lighting") return [];
  const { glow, body } = (SHAPES[device.symbol] ?? globe)(device);
  const light = lightOf(device);
  const lamp: Solid = {
    source: element.id,
    mesh: glow,
    material: "furniture",
    color: lightColor(light),
    lamp: light.switch,
  };
  if (body === undefined) return [lamp];
  return [lamp, { source: element.id, mesh: body, material: "furniture", color: METAL }];
};

export const LUMINAIRE_SOLIDS: SolidRepresentation = { kind: DEVICE, solids: solidsOf };
