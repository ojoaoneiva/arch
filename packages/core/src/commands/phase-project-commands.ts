/** Renovation phase of elements (doc 04 principle 7) and project-wide settings (north, latitude). */
import type { ElementId } from "../ids.ts";
import type { Element, Phase, Project } from "../model/model.ts";
import { projectSchema } from "../model/schemas.ts";
import { err, ok } from "../result.ts";
import { emptyChanges } from "./changes.ts";
import type { Command } from "./command.ts";

const withPhase = (element: Element, phase: Phase | undefined): Element => {
  const rest = { ...element };
  delete rest.phase;
  return phase === undefined || phase === "new" ? rest : { ...rest, phase };
};

export interface PhaseEntry {
  readonly id: ElementId;
  readonly phase: Phase | undefined;
}

/** Sets the phase of each element; "new" is stored as no phase. */
export const setPhases = (entries: readonly PhaseEntry[]): Command => ({
  type: "element.set-phase",
  apply: (model) => {
    const next = new Map(model.elements);
    const before: PhaseEntry[] = [];
    for (const { id, phase } of entries) {
      const existing = next.get(id);
      if (existing === undefined) return err({ code: "element-not-found", id });
      before.push({ id, phase: existing.phase });
      next.set(id, withPhase(existing, phase));
    }
    const ids = entries.map((entry) => entry.id);
    return ok({
      model: { ...model, elements: next },
      changes: { ...emptyChanges(), elements: { added: [], updated: ids, removed: [] } },
      inverse: setPhases(before),
    });
  },
});

export const setElementsPhase = (ids: readonly ElementId[], phase: Phase | undefined): Command =>
  setPhases(ids.map((id) => ({ id, phase })));

export type ProjectPatch = Partial<
  Pick<Project, "name" | "latitude" | "north" | "info" | "finishes" | "materials" | "ink">
>;

export const updateProject = (patch: ProjectPatch): Command => ({
  type: "project.update",
  apply: (model) => {
    const parsed = projectSchema.safeParse({ ...model.project, ...patch, id: model.project.id });
    if (!parsed.success) {
      return err({ code: "invalid-input", issues: parsed.error.issues.map((i) => i.message) });
    }
    const before = model.project;
    const project = Object.fromEntries(
      Object.entries(parsed.data).filter(([, v]) => v !== undefined),
    ) as unknown as Project;
    return ok({
      model: { ...model, project },
      changes: emptyChanges(),
      inverse: replaceProject(before),
    });
  },
});

const replaceProject = (project: Project): Command => ({
  type: "project.replace",
  apply: (model) =>
    ok({
      model: { ...model, project },
      changes: emptyChanges(),
      inverse: replaceProject(model.project),
    }),
});
