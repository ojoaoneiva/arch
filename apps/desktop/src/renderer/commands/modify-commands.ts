/** The Modify column (A6 · F2; icons from the library board). Snap and Orto are toggles. */
import type { IconRef } from "../icons/icon-library.ts";
import { withSequences, type AppCommand, type BarLayout } from "./command-registry.ts";

/** The third item lists the key sequences, space-separated: the first is shown in tooltips. */
type Entry = readonly [id: string, icon: IconRef, sequences?: string];

const command = ([id, icon, sequences]: Entry): AppCommand =>
  withSequences({ id, labelKey: `modify.${id}`, icon }, sequences);

const TOOLS: readonly Entry[] = [
  ["select", "modify/select"],
  ["move", "modify/move", "MV M"],
  ["rotate", "modify/rotate", "RO"],
  ["copy", "modify/copy", "CO CP"],
  ["scale", "modify/scale", "RE SC"],
  ["mirror", "modify/mirror", "MM MI"],
  ["offset", "modify/offset", "OF O"],
  ["array", "modify/array", "AR"],
  ["trim", "modify/trim", "TR"],
  ["corners", "modify/fillet", "F"],
  ["booleans", "modify/union"],
  ["measure", "modify/measure"],
];

const TOGGLES: readonly Entry[] = [
  ["snap", "modify/snap"],
  ["ortho", "modify/ortho"],
  ["comments", "modify/comments"],
  ["separators", "building/room"],
];

/**
 * Reached from the keyboard only (doc 08): Delete/DE/E and AL left the bar; Estender lives in
 * the "Aparar e estender" family, whose menu the column does not draw yet. Calibrar (base image
 * scale, M1.7) waits for the image tools' place in the layout. EH, EU and RH are Revit's own
 * for hiding in the view, showing again and revealing what is hidden (M11.4).
 */
export const KEYBOARD_COMMANDS: readonly AppCommand[] = (
  [
    ["extend", "modify/extend", "EX"],
    ["delete", "modify/trim", "DE E"],
    ["calibrate", "modify/measure", "CAL"],
    ["conceal", "modify/select", "EH"],
    ["unconceal", "modify/select", "EU"],
    ["reveal", "modify/select", "RH"],
  ] as const satisfies readonly Entry[]
).map(command);

export const MODIFY_COMMANDS: readonly AppCommand[] = [
  ...TOOLS.map(command),
  ...TOGGLES.map((entry) => ({ ...command(entry), toggle: true })),
];

/** Sections of the column, separated by a short divider, as on the board. */
export const MODIFY_LAYOUT: BarLayout = [
  ["select"],
  ["move", "rotate", "copy", "scale", "mirror", "offset", "array", "trim", "corners", "booleans"],
  ["measure"],
  ["snap", "ortho"],
  ["comments", "separators"],
];
