/** Standard Ctrl shortcuts for the document (doc 08, section 2.2): undo, redo and file actions. */

export type EditAction = "undo" | "redo" | "save" | "saveAs" | "open" | "new";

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
};
const SHIFTED: Readonly<Record<string, EditAction>> = { z: "redo", s: "saveAs" };

export const editActionFor = (chord: KeyChord): EditAction | undefined => {
  if (!(chord.ctrlKey || chord.metaKey) || chord.altKey) return undefined;
  const key = chord.key.toLowerCase();
  return (chord.shiftKey ? SHIFTED : PLAIN)[key];
};
