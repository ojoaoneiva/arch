/**
 * Phase filters of a renovation project (M2.9, doc 04 principle 7): everything, the demolition
 * plan (what exists, marking what goes) and the new situation (what stays plus what is built).
 */
import type { Phase } from "@grafita/core";

export const PHASE_FILTERS = ["all", "demolition", "proposed"] as const;
export type PhaseFilter = (typeof PHASE_FILTERS)[number];

const SETS: Readonly<Record<PhaseFilter, ReadonlySet<Phase> | undefined>> = {
  all: undefined,
  demolition: new Set<Phase>(["existing", "demolished"]),
  proposed: new Set<Phase>(["existing", "new"]),
};

export const phasesOf = (filter: PhaseFilter): ReadonlySet<Phase> | undefined => SETS[filter];

/** The filter that shows `phases` (everything when no filter matches). */
export const filterOf = (phases: ReadonlySet<Phase> | undefined): PhaseFilter =>
  PHASE_FILTERS.find((filter) => SETS[filter] === phases) ?? "all";
