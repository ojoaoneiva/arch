/**
 * Pessoas in the Figuras tool (M10.27): one click sets down the chosen person; Space turns it a
 * quarter first. The person looks away from the building's plan until turned in Properties.
 */
import {
  addElement,
  DEFAULT_ENTOURAGE,
  ENTOURAGE,
  newElementId,
  type Element,
  type ElementId,
  type EntourageFigure,
  type Vec2,
} from "@grafita/core";
import { entouragePlan } from "@grafita/views";
import { hintOnly, PREVIEW_SOURCE, type Tool, type ToolContext, type ToolStep } from "../tool.ts";

export const PERSON_HINT = "hint.personPlace";
const QUARTER = Math.PI / 2;

const personAt = (
  context: ToolContext,
  { figure, position, turns }: { figure: EntourageFigure; position: Vec2; turns: number },
  id: ElementId,
): Element => ({
  id,
  kind: ENTOURAGE,
  levelId: context.levelId,
  props: { ...DEFAULT_ENTOURAGE, figure, position, rotation: turns * QUARTER },
});

export const createEntourageTool = (chosen: (context: ToolContext) => EntourageFigure): Tool => {
  let cursorAt: Vec2 | undefined;
  let turns = 0;
  const waiting = (): ToolStep => hintOnly(PERSON_HINT);
  const show = (context: ToolContext, position: Vec2): ToolStep => {
    const person = personAt(context, { figure: chosen(context), position, turns }, PREVIEW_SOURCE);
    const drawn = entouragePlan.draw(person, { model: context.model, drawPart: () => [] });
    return { ...waiting(), preview: drawn.filter((p) => p.kind !== "fill") };
  };
  return {
    repeats: true,
    start: waiting,
    pointerDown: (context, position) => {
      const placed = { figure: chosen(context), position, turns };
      return { ...waiting(), command: addElement(personAt(context, placed, newElementId())) };
    },
    pointerMove: (context, position) => {
      cursorAt = position;
      return show(context, position);
    },
    flip: (context) => {
      if (cursorAt === undefined) return undefined;
      turns = (turns + 1) % 4;
      return show(context, cursorAt);
    },
    finish: waiting,
  };
};
