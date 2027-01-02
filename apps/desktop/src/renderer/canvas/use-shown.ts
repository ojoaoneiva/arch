/**
 * What the 3D view shows of the model (M2.7): the settings with the style really drawn, and the
 * solids of the levels, phases and block in view, built as a maquette in those styles.
 */
import type { View3dSettings } from "../editor/bim/view3d-options.ts";
import { maquetteKind, shownFilter } from "../editor/bim/view3d-options.ts";
import { styleLook } from "@grafita/render3d";
import {
  BIM_SOLIDS,
  createSolidRegistry,
  deriveSolids,
  maquetteSolids,
  type Solid,
  type SolidFilter,
} from "@grafita/views";
import { withHosted, type ElementId, type Model } from "@grafita/core";
import { useEffect, useMemo } from "react";
import { useEditorValue } from "../app/use-editor-value.ts";
import { concealedAt } from "../editor/conceal-place.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { fadedOutside } from "../editor/space/blocks.ts";

const SOLIDS = createSolidRegistry(BIM_SOLIDS);

/** The style drawn: while the bucket is on, one that shows the finishes (M10.11). */
const styleShown = (style: View3dSettings["style"], painting: boolean): View3dSettings["style"] =>
  painting && !styleLook(style).finishes ? "shaded" : style;

/** The settings with the style really drawn. */
export const useDrawn = (session: EditorSession, settings: View3dSettings): View3dSettings => {
  const painting = useEditorValue(session, (s) => s.space.cursor === "bucket", false);
  const revealing = useEditorValue(session, (s) => s.revealing === "scene", false);
  return useMemo(
    // The working view's grey tells apart what is hidden and what is not (M11.5).
    () => ({ ...settings, style: revealing ? "grey" : styleShown(settings.style, painting) }),
    [settings, painting, revealing],
  );
};

/** What the view shows: the solids, the same ones with the rest of the block faint. */
export interface Shown {
  readonly model: Model;
  readonly filter: SolidFilter;
  /** The same, only the level being edited: the library's models have no faint look. */
  readonly near: SolidFilter;
  readonly whole: readonly Solid[];
  readonly solids: readonly Solid[];
}

/** What the 3D view hides, with what it hosts (M11.4). */
const useConcealed = (session: EditorSession, model: Model): ReadonlySet<ElementId> => {
  const target = useEditorValue(session, (s) => s.target, session.state().target);
  return useMemo(() => withHosted(model, concealedAt(model, target, "scene")), [model, target]);
};

/** While the hidden elements are being shown: they in colour, the rest half through (M11.5). */
const told = (
  solids: readonly Solid[],
  hidden: ReadonlySet<ElementId> | undefined,
): readonly Solid[] =>
  hidden === undefined
    ? solids
    : solids.map((s) =>
        hidden.has(s.source) || (s.covers !== undefined && hidden.has(s.covers))
          ? { ...s, revealed: true as const }
          : { ...s, veiled: true as const },
      );

export const useShown = (session: EditorSession, settings: View3dSettings): Shown => {
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const phases = useEditorValue(session, (s) => s.phases, undefined);
  const blocks = useEditorValue(session, (s) => s.space.blocks, session.state().space.blocks);
  const { level, explode, style } = settings;
  const concealed = useConcealed(session, model);
  const revealing = useEditorValue(session, (s) => s.revealing === "scene", false);
  const hidden = revealing ? undefined : concealed;
  const filter = useMemo(
    () => ({ ...shownFilter(model, { level, explode }, phases), hidden }),
    [model, level, explode, phases, hidden],
  );
  const isolated = filter.open === true ? level : undefined;
  useEffect(() => {
    session.space.setScene({ isolated, explode: filter.explode });
  }, [session, isolated, filter]);
  const derived = useMemo(() => deriveSolids(model, SOLIDS, filter), [model, filter]);
  const kind = maquetteKind(style);
  const whole = useMemo(
    () => (kind === undefined ? derived : maquetteSolids(model, derived, kind)),
    [derived, model, kind],
  );
  const { level: entered, group } = blocks;
  const solids = useMemo(
    () =>
      fadedOutside(told(whole, revealing ? concealed : undefined), model, {
        level: entered,
        group,
      }),
    [whole, model, entered, group, revealing, concealed],
  );
  // The library's models have no faint look: inside a block only its own are placed.
  const near = useMemo(
    () => (entered === undefined ? filter : { ...filter, levels: new Set([entered]) }),
    [filter, entered],
  );
  return { model, filter, near, whole, solids };
};
