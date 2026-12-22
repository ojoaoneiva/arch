/** The Modify column (A6 · F2; icons from the library board). Snap and Orto are toggles. */
import type { IconRef } from "../icons/icon-library.ts";
import type { AppCommand, BarLayout } from "./command-registry.ts";

type Entry = readonly [id: string, icon: IconRef, shortcut?: string];

const command = ([id, icon, shortcut]: Entry): AppCommand => ({
  id,
  labelKey: `modify.${id}`,
  icon,
  ...(shortcut === undefined ? {} : { shortcut }),
});

const TOOLS: readonly Entry[] = [
  ["select", "modify/select"],
  ["move", "modify/move", "MV"],
  ["rotate", "modify/rotate", "RO"],
  ["copy", "modify/copy", "CO"],
  ["scale", "modify/scale"],
  ["mirror", "modify/mirror", "MM"],
  ["offset", "modify/offset"],
  ["array", "modify/array", "AR"],
  ["trim", "modify/trim"],
  ["corners", "modify/fillet"],
  ["booleans", "modify/union"],
  ["measure", "modify/measure"],
];

const TOGGLES: readonly Entry[] = [
  ["snap", "modify/snap"],
  ["ortho", "modify/ortho"],
  ["comments", "modify/comments"],
];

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
  ["comments"],
];
