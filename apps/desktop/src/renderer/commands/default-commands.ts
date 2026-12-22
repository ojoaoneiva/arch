/** The commands of the approved layout (doc 08, A6 · F2). Behaviour arrives with each tool. */
import type { AppCommand, CommandGroup } from "./command-registry.ts";
import type { IconName } from "../icons/icon-set.ts";

const define = (
  group: CommandGroup,
  entries: readonly (readonly [id: IconName, shortcut?: string])[],
  namespace: "toolbar" | "modify",
): AppCommand[] =>
  entries.map(([id, shortcut]) => ({
    id,
    labelKey: `${namespace}.${id}`,
    icon: id,
    group,
    ...(shortcut === undefined ? {} : { shortcut }),
  }));

export const DEFAULT_COMMANDS: readonly AppCommand[] = [
  ...define(
    "building",
    [["wall", "WA"], ["floor", "SB"], ["ceiling"], ["roof"], ["stair"], ["structure"]],
    "toolbar",
  ),
  ...define("openings", [["door", "DR"], ["window", "WN"], ["opening"]], "toolbar"),
  ...define("spaces", [["room", "RM"], ["level"], ["terrain"]], "toolbar"),
  ...define("library", [["materials"], ["import"], ["furniture"], ["joinery"]], "toolbar"),
  ...define(
    "drawing",
    [
      ["line", "LI"],
      ["shapes", "REC"],
      ["dimension", "DI"],
      ["text", "TX"],
      ["hatch", "H"],
      ["section"],
      ["sheet"],
      ["schedules"],
    ],
    "toolbar",
  ),
  ...define(
    "modify",
    [
      ["select"],
      ["move", "MV"],
      ["rotate", "RO"],
      ["copy", "CO"],
      ["mirror", "MM"],
      ["array", "AR"],
      ["measure"],
    ],
    "modify",
  ),
  ...define("toggles", [["snap"], ["ortho"]], "modify"),
];

/** Toolbar groups in order, separated by a thin divider (doc 08, section 10). */
export const TOOLBAR_GROUPS: readonly CommandGroup[] = [
  "building",
  "openings",
  "spaces",
  "library",
  "drawing",
];
