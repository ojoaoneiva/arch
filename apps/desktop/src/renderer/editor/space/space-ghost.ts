/** The solids a command would change, for the 3D view's preview; the model stays as it is. */
import { dependantsOf, type CommandContext, type ElementId } from "@grafita/core";
import { deriveSolids, type Solid, type SolidFilter } from "@grafita/views";
import type { SessionSetup } from "../session-working.ts";
import type { SpaceGhost } from "./space-types.ts";

/** Tells a surface by its place and colour. */
const lookOf = ({ source, level, color, mesh }: Solid): string =>
  [source, level, color, mesh.positions.length, mesh.positions.slice(0, 9)].join("|");

export const ghostSolids = (
  setup: SessionSetup,
  ghost: SpaceGhost | undefined,
  filter: SolidFilter,
): readonly Solid[] => {
  if (ghost === undefined) return [];
  const before = setup.document.model();
  const context: CommandContext = { registry: setup.definitions };
  const applied = ghost.command.apply(before, context);
  if (!applied.ok) return [];
  const { model, changes } = applied.value;
  const changed: ElementId[] = [...changes.elements.added, ...changes.elements.updated];
  // A door follows its wall although the command does not name it.
  const only = new Set([...changed, ...dependantsOf(model, setup.definitions, changed)]);
  const levels = ghost.level === undefined ? filter.levels : new Set([ghost.level]);
  const wanted = { ...filter, only, levels };
  const after = deriveSolids(model, setup.solids, wanted);
  if (!ghost.paint) return after;
  const looks = new Set(deriveSolids(before, setup.solids, wanted).map(lookOf));
  return after.filter((s) => s.color !== undefined && !looks.has(lookOf(s)));
};
