/** Every interface command of the approved layout (doc 08, A6 · F2). */
import type { AppCommand } from "./command-registry.ts";
import { KEYBOARD_COMMANDS, MODIFY_COMMANDS } from "./modify-commands.ts";
import { TOOLBAR_COMMANDS } from "./toolbar-commands.ts";

export { KEYBOARD_COMMANDS, MODIFY_LAYOUT } from "./modify-commands.ts";
export { TOOLBAR_LAYOUT } from "./toolbar-commands.ts";

export const DEFAULT_COMMANDS: readonly AppCommand[] = [
  ...TOOLBAR_COMMANDS,
  ...MODIFY_COMMANDS,
  ...KEYBOARD_COMMANDS,
];
