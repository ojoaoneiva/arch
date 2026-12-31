/**
 * The colour of the Monocromático style (M10.28, ADR-075): one for the whole project, or one of
 * its own for a view ("Cor só nesta vista"). Pure; both changes are commands (rule 2).
 */
import {
  putView,
  updateProject,
  type Command,
  type Model,
  type MonochromeInk,
  type View,
} from "@grafita/core";
import { inkOfView } from "@grafita/views";
import type { Field } from "./field.ts";

/** Ready colours: the reference blue first, then the pink one and others that read on white. */
export const INK_SWATCHES: readonly string[] = [
  "#173289",
  "#b57b93",
  "#1f6f5c",
  "#a4452c",
  "#5b4a8a",
  "#3c4043",
];

const FILLS = ["0", "0.5", "1"] as const;

const nearestFill = (fill: number): string =>
  FILLS.reduce((best, f) =>
    Math.abs(Number(f) - fill) < Math.abs(Number(best) - fill) ? f : best,
  );

const HEX = /^#[0-9a-f]{6}$/;

const ownField = (view: View): Field => ({
  key: "ink.own",
  labelKey: "properties.view.inkOwn",
  kind: "select",
  value: view.ink === undefined ? "no" : "yes",
  options: [
    { value: "yes", label: "properties.yes" },
    { value: "no", label: "properties.no" },
  ],
});

/** Its fields, for a 2D or 3D view; without a view (the live 3D one) only the project's. */
export const inkFields = (model: Model, view: View | undefined): readonly Field[] => {
  const ink = inkOfView(model, view);
  return [
    {
      key: "ink.color",
      labelKey: "properties.view.inkColor",
      kind: "color",
      value: ink.color,
      options: INK_SWATCHES.map((value) => ({ value, label: value, literal: true })),
    },
    {
      key: "ink.fill",
      labelKey: "properties.view.inkFill",
      kind: "select",
      value: nearestFill(ink.fill),
      options: FILLS.map((value) => ({ value, label: `views.inkFill.${value.replace(".", "")}` })),
    },
    ...(view === undefined ? [] : [ownField(view)]),
  ];
};

/** The ink after an edit of its colour or its fill, or undefined for a bad value. */
export const inkChange = (
  ink: MonochromeInk,
  key: string,
  raw: string,
): MonochromeInk | undefined => {
  if (key === "ink.color") {
    const color = raw.trim().toLowerCase();
    return HEX.test(color) ? { ...ink, color } : undefined;
  }
  const fill = Number(raw);
  return key === "ink.fill" && raw !== "" && fill >= 0 && fill <= 1 ? { ...ink, fill } : undefined;
};

/** The command of an edit: on the view when it has its own ink, else on the project. */
export const inkCommand = (
  model: Model,
  view: View | undefined,
  key: string,
  raw: string,
): Command | undefined => {
  const ink = inkOfView(model, view);
  if (key === "ink.own")
    return view === undefined
      ? undefined
      : putView({ ...view, ink: raw === "yes" ? ink : undefined });
  const changed = inkChange(ink, key, raw);
  if (changed === undefined) return undefined;
  return view?.ink === undefined
    ? updateProject({ ink: changed })
    : putView({ ...view, ink: changed });
};
