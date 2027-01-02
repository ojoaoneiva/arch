/**
 * Standard Ctrl shortcuts for the document (doc 08, section 2.2): undo, redo, select all, copy,
 * cut, paste, duplicate (M5C.2) and file actions.
 */

export type EditAction =
  | "undo"
  | "redo"
  | "save"
  | "saveAs"
  | "open"
  | "new"
  | "openModel"
  | "openDemoInterior"
  | "openDemoExterior"
  | "openDemoTropical"
  | "openDemoDusk"
  | "openDemoMaquette"
  | "selectAll"
  | "copy"
  | "cut"
  | "paste"
  | "duplicate";

export interface KeyChord {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
}

const PLAIN: Readonly<Record<string, EditAction>> = {
  z: "undo",
  y: "redo",
  s: "save",
  o: "open",
  n: "new",
  a: "selectAll",
  c: "copy",
  x: "cut",
  v: "paste",
  d: "duplicate",
};
const SHIFTED: Readonly<Record<string, EditAction>> = { z: "redo", s: "saveAs" };

export const editActionFor = (chord: KeyChord): EditAction | undefined => {
  if (!(chord.ctrlKey || chord.metaKey) || chord.altKey) return undefined;
  const key = chord.key.toLowerCase();
  return (chord.shiftKey ? SHIFTED : PLAIN)[key];
};
